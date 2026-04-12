import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import styled from 'styled-components'
import { Button } from '../libs/ui/Button'
import { Card, CardBody, CardTitle } from '../libs/ui/Card'
import { Alert } from '../libs/ui/Alert'
import { ProjectCardSkeleton } from '../components/ProjectCardSkeleton'
import { PageTitle } from '../libs/layout/PageTitle'
import { Row } from '../libs/layout/Stack'
import { useAuth } from '../context/AuthContext'
import {
  ApiError,
  deleteProjectApi,
  listProjectsApi,
} from '../api/apiService'
import type { Project } from '../mock/types'
import { ProjectCardMenu } from '../components/ProjectCardMenu'
import { ProjectCreateModal } from '../components/ProjectCreateModal'
import { ProjectDeleteModal } from '../components/ProjectDeleteModal'
import { PaginationBar } from '../libs/ui/PaginationBar'
import {
  formatProjectCreatedAt,
  projectCreatedByLabel,
} from '../lib/formatProjectMeta'
import {
  parsePageFromQuery,
  parseRowsPerPageFromQuery,
  pruneProjectsListQueryParams,
} from '../lib/urlQueryParsers'

const Grid = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space.md};
  grid-template-columns: 1fr;

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (min-width: ${({ theme }) => theme.breakpoints.lg}) {
    grid-template-columns: repeat(3, 1fr);
  }
`

const ProjectCard = styled(Card)`
  height: ${({ theme }) => theme.layout.projectCardMinHeight};
  display: flex;
  flex-direction: column;
  overflow: visible;
  position: relative;
  transition: box-shadow 0.15s ease;

  &:hover {
    box-shadow: ${({ theme }) => theme.shadow.md};
  }
`

const ProjectCardLink = styled(Link)`
  text-decoration: none;
  color: inherit;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
`

const CardInner = styled(CardBody)`
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: ${({ theme }) => theme.space.md};

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    padding: ${({ theme }) => theme.space.lg};
  }
`

const TitleRow = styled.div<{ $padForMenu?: boolean }>`
  padding-right: ${({ $padForMenu, theme }) => ($padForMenu ? '2.75rem' : '0')};
`

const ProjectTitle = styled(CardTitle)`
  flex-shrink: 0;
  margin-bottom: ${({ theme }) => theme.space.xs};
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  word-break: break-word;
`

const Desc = styled.p`
  flex: 1;
  min-height: 0;
  margin: ${({ theme }) => `${theme.space.xs} 0 0`};
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.textMuted};
  line-height: 1.45;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  overflow: hidden;
  word-break: break-word;
`

const DescSpacer = styled.div`
  flex: 1;
  min-height: 0;
`

const MetaRow = styled.div`
  flex-shrink: 0;
  margin-top: ${({ theme }) => theme.space.sm};
  padding-top: ${({ theme }) => theme.space.sm};
  border-top: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
  font-size: 0.75rem;
  line-height: 1.45;
  color: ${({ theme }) => theme.colors.textMuted};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space['2xs']};
`

const EmptyCard = styled(Card)`
  grid-column: 1 / -1;
`

const EmptyDesc = styled.p`
  margin: 0;
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.textMuted};
  line-height: 1.45;
`

const PaginationToolbar = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  width: 100%;
  min-width: 0;
  margin-bottom: ${({ theme }) => theme.space.md};
  padding: ${({ theme }) => `${theme.space.xs} ${theme.space.md}`};
  background: ${({ theme }) => theme.colors.surface};
  border: ${({ theme }) => theme.borders.hairline} solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  box-shadow: ${({ theme }) => theme.shadow.sm};
`

const SKELETON_CARD_COUNT = 6
const ROWS_PER_PAGE_OPTIONS = [10, 20, 30] as const
const DEFAULT_ROWS_PER_PAGE = ROWS_PER_PAGE_OPTIONS[0]

/** Lists projects the user can access; create modal bumps `reloadNonce` to refetch after add. */
export function ProjectsPage() {
  const { token, user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [projectToEdit, setProjectToEdit] = useState<Project | null>(null)
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deletingProject, setDeletingProject] = useState(false)
  const [listTotal, setListTotal] = useState(0)
  /** Incremented when a new project is created so `load` runs even if `page`/`pageSize` are unchanged. */
  const [reloadNonce, setReloadNonce] = useState(0)

  const page = useMemo(
    () => parsePageFromQuery(searchParams.get('page')),
    [searchParams],
  )
  const pageSize = useMemo(
    () =>
      parseRowsPerPageFromQuery(
        searchParams.get('limit'),
        ROWS_PER_PAGE_OPTIONS,
        DEFAULT_ROWS_PER_PAGE,
      ),
    [searchParams],
  )

  const mergeProjectsQuery = useCallback(
    (patch: Record<string, string | undefined>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(patch)) {
            if (v === undefined) continue
            if (v === '') next.delete(k)
            else next.set(k, v)
          }
          pruneProjectsListQueryParams(next, DEFAULT_ROWS_PER_PAGE)
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      const res = await listProjectsApi(token, {
        page,
        limit: pageSize,
      })
      setProjects(res.projects)
      setListTotal(res.total)
      if (res.page !== page) {
        mergeProjectsQuery({ page: String(res.page) })
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to load projects',
      )
    } finally {
      setLoading(false)
    }
  }, [token, page, pageSize, mergeProjectsQuery])

  useEffect(() => {
    void load()
  }, [load, reloadNonce])

  const existingNamesLowercase = useMemo(() => {
    const s = new Set(projects.map((p) => p.name.toLowerCase()))
    if (projectToEdit) {
      s.delete(projectToEdit.name.toLowerCase())
    }
    return s
  }, [projects, projectToEdit])

  const projectModalOpen = createOpen || projectToEdit != null

  async function handleConfirmDeleteProject() {
    if (!token || !projectToDelete) return
    setDeletingProject(true)
    setDeleteError(null)
    try {
      await deleteProjectApi(token, projectToDelete.id)
      setProjectToDelete(null)
      setReloadNonce((n) => n + 1)
    } catch (err) {
      setDeleteError(
        err instanceof ApiError ? err.message : 'Could not delete project',
      )
    } finally {
      setDeletingProject(false)
    }
  }

  return (
    <>
      <Row $justify="space-between" $align="flex-start" $wrap style={{ marginBottom: '1.5rem' }}>
        <PageTitle style={{ marginBottom: 0 }}>Projects</PageTitle>
        <Button
          type="button"
          onClick={() => {
            setProjectToEdit(null)
            setCreateOpen(true)
          }}
          disabled={loading}
        >
          New project
        </Button>
      </Row>

      {error && (
        <Alert $tone="error" style={{ marginBottom: 16 }}>
          {error}
        </Alert>
      )}

      {listTotal > 0 ? (
        <PaginationToolbar>
          <PaginationBar
            variant="inline"
            page={page}
            total={listTotal}
            limit={pageSize}
            onPageChange={(p) => mergeProjectsQuery({ page: String(p) })}
            disabled={loading}
            aria-label="Projects pagination"
            pageSize={pageSize}
            pageSizeOptions={ROWS_PER_PAGE_OPTIONS}
            onPageSizeChange={(n) => {
              mergeProjectsQuery({ page: '1', limit: String(n) })
            }}
          />
        </PaginationToolbar>
      ) : null}

      {loading ? (
        <Grid aria-busy="true" aria-label="Loading projects">
          {Array.from({ length: SKELETON_CARD_COUNT }, (_, i) => (
            <ProjectCardSkeleton key={i} />
          ))}
        </Grid>
      ) : projects.length === 0 && !error ? (
        <EmptyCard>
          <CardBody>
            <CardTitle>No projects yet</CardTitle>
            <EmptyDesc>Create a project to start tracking tasks.</EmptyDesc>
            <Button
              type="button"
              onClick={() => {
                setProjectToEdit(null)
                setCreateOpen(true)
              }}
              style={{ marginTop: '1rem' }}
            >
              Create project
            </Button>
          </CardBody>
        </EmptyCard>
      ) : (
        <Grid>
          {projects.map((p) => {
            const isOwner = Boolean(user && p.owner_id === user.id)
            return (
              <ProjectCard key={p.id}>
                <CardInner>
                  {isOwner ? (
                    <ProjectCardMenu
                      onEdit={() => {
                        setCreateOpen(false)
                        setProjectToEdit(p)
                      }}
                      onDelete={() => {
                        setDeleteError(null)
                        setProjectToDelete(p)
                      }}
                    />
                  ) : null}
                  <ProjectCardLink to={`/projects/${p.id}`}>
                    <TitleRow $padForMenu={isOwner}>
                      <ProjectTitle title={p.name}>{p.name}</ProjectTitle>
                    </TitleRow>
                    {p.description ? (
                      <Desc title={p.description}>{p.description}</Desc>
                    ) : (
                      <DescSpacer aria-hidden />
                    )}
                    <MetaRow>
                      <span>{formatProjectCreatedAt(p.created_at)}</span>
                      <span>
                        {projectCreatedByLabel(
                          p.owner_id,
                          p.owner_name,
                          user?.id ?? null,
                        )}
                      </span>
                    </MetaRow>
                  </ProjectCardLink>
                </CardInner>
              </ProjectCard>
            )
          })}
        </Grid>
      )}

      {token && (
        <ProjectCreateModal
          open={projectModalOpen}
          onClose={() => {
            setCreateOpen(false)
            setProjectToEdit(null)
          }}
          token={token}
          existingNamesLowercase={existingNamesLowercase}
          projectToEdit={projectToEdit}
          onSaved={() => {
            mergeProjectsQuery({ page: '1' })
            setReloadNonce((n) => n + 1)
          }}
        />
      )}

      {token && (
        <ProjectDeleteModal
          open={projectToDelete != null}
          projectName={projectToDelete?.name ?? ''}
          onClose={() => {
            if (!deletingProject) {
              setProjectToDelete(null)
              setDeleteError(null)
            }
          }}
          onConfirm={handleConfirmDeleteProject}
          deleting={deletingProject}
          error={deleteError}
        />
      )}
    </>
  )
}
