import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import styled from 'styled-components'
import { Button } from '../libs/ui/Button'
import { Card, CardBody, CardTitle } from '../libs/ui/Card'
import { Spinner } from '../libs/ui/Spinner'
import { Alert } from '../libs/ui/Alert'
import { PageTitle } from '../libs/layout/PageTitle'
import { Row } from '../libs/layout/Stack'
import { useAuth } from '../context/AuthContext'
import { listProjects, MockApiError } from '../mock/mockApi'
import type { Project } from '../mock/types'
import { ProjectCreateModal } from '../components/ProjectCreateModal'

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

const ProjectLink = styled(Link)`
  text-decoration: none;
  color: inherit;
  display: block;
  height: 100%;
  border-radius: ${({ theme }) => theme.radii.md};
  transition: box-shadow 0.15s;

  &:hover {
    box-shadow: ${({ theme }) => theme.shadow.md};
  }
`

const EmptyCard = styled(Card)`
  grid-column: 1 / -1;
`

const Desc = styled.p`
  margin: 0;
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.textMuted};
  line-height: 1.45;
`

export function ProjectsPage() {
  const { token } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      const res = await listProjects(token)
      setProjects(res.projects)
    } catch (err) {
      setError(
        err instanceof MockApiError ? err.message : 'Failed to load projects',
      )
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  const existingNamesLowercase = useMemo(
    () => new Set(projects.map((p) => p.name.toLowerCase())),
    [projects],
  )

  if (loading) {
    return <Spinner />
  }

  return (
    <>
      <Row $justify="space-between" $align="flex-start" $wrap style={{ marginBottom: 24 }}>
        <PageTitle style={{ marginBottom: 0 }}>Projects</PageTitle>
        <Button type="button" onClick={() => setCreateOpen(true)}>
          New project
        </Button>
      </Row>

      {error && (
        <Alert $tone="error" style={{ marginBottom: 16 }}>
          {error}
        </Alert>
      )}

      {projects.length === 0 && !error ? (
        <EmptyCard>
          <CardBody>
            <CardTitle>No projects yet</CardTitle>
            <Desc>Create a project to start tracking tasks.</Desc>
            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              style={{ marginTop: 16 }}
            >
              Create project
            </Button>
          </CardBody>
        </EmptyCard>
      ) : (
        <Grid>
          {projects.map((p) => (
            <Card key={p.id}>
              <ProjectLink to={`/projects/${p.id}`}>
                <CardBody>
                  <CardTitle>{p.name}</CardTitle>
                  {p.description ? <Desc>{p.description}</Desc> : null}
                </CardBody>
              </ProjectLink>
            </Card>
          ))}
        </Grid>
      )}

      {token && (
        <ProjectCreateModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          token={token}
          existingNamesLowercase={existingNamesLowercase}
          onCreated={() => void load()}
        />
      )}
    </>
  )
}
