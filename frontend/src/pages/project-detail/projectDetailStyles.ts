import styled from 'styled-components'
import { Button } from '../../libs/ui/Button'
import { Select } from '../../libs/ui/Select'

export const DragDropHint = styled.p`
  margin: 0 0 ${({ theme }) => theme.space.sm};
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.textMuted};
  line-height: 1.4;
`

export const DragDropSection = styled.div`
  padding: ${({ theme }) => `${theme.space.md} ${theme.space.md}`};
  padding-bottom: ${({ theme }) => theme.space.sm};
  border-bottom: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
`

export const StatusDropZones = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space.sm};
`

export const StatusDropZone = styled.div<{ $active?: boolean }>`
  flex: 1 1 5.5rem;
  min-height: 2.5rem;
  padding: ${({ theme }) => theme.space.sm};
  border: ${({ theme }) => theme.borders.hairline} dashed
    ${({ theme, $active }) => ($active ? theme.colors.primary : theme.colors.border)};
  border-radius: ${({ theme }) => theme.radii.sm};
  background: ${({ theme, $active }) => ($active ? theme.colors.bg : theme.colors.surface)};
  color: ${({ theme, $active }) => ($active ? theme.colors.primary : theme.colors.textMuted)};
  font-size: 0.8125rem;
  font-weight: 600;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
  transition:
    background 0.12s ease,
    border-color 0.12s ease,
    color 0.12s ease;
`

export const DraggableTaskRow = styled.tr<{
  $isDragging?: boolean
  $reorderLine?: 'before' | 'after' | null
}>`
  cursor: grab;

  &:active {
    cursor: grabbing;
  }

  ${({ $isDragging }) =>
    $isDragging &&
    `
    opacity: 0.55;
  `}

  ${({ $reorderLine, theme }) =>
    $reorderLine === 'before'
      ? `box-shadow: inset 0 3px 0 0 ${theme.colors.primary};`
      : $reorderLine === 'after'
        ? `box-shadow: inset 0 -3px 0 0 ${theme.colors.primary};`
        : ''}
`

export const TableWrap = styled.div`
  overflow-x: auto;
  margin-top: ${({ theme }) => theme.space.md};
  border: ${({ theme }) => theme.borders.hairline} solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.surface};

  .hide-sm {
    @media (max-width: ${({ theme }) => theme.breakpoints.belowMd}) {
      display: none;
    }
  }
`

export const Table = styled.table`
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 0.875rem;
`

export const Th = styled.th`
  text-align: left;
  padding: ${({ theme }) => theme.space.sm} ${({ theme }) => theme.space.md};
  border-bottom: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.textMuted};
  font-weight: 600;
  white-space: nowrap;
`

export const TaskTitleTh = styled(Th)`
  width: 34%;
  min-width: 5rem;
`

export const TaskPriorityTh = styled(Th)`
  width: 5.5rem;
`

export const TaskStatusTh = styled(Th)`
  width: 9rem;
`

export const TaskAssigneeTh = styled(Th)`
  width: 11rem;
`

export const TaskDueTh = styled(Th)`
  width: 7rem;
`

export const Td = styled.td`
  padding: ${({ theme }) => theme.space.sm} ${({ theme }) => theme.space.md};
  border-bottom: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
  vertical-align: middle;
  min-width: 0;
`

export const TitleDataTd = styled(Td)`
  min-width: 0;
`

export const CellEllipsis = styled.span`
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

export const ActionsTh = styled(Th)`
  text-align: right;
  width: 9.5rem;
  min-width: 8rem;
`

export const ActionsTd = styled(Td)`
  text-align: right;
  white-space: nowrap;
  min-width: 8rem;
`

export const TaskActions = styled.div`
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.space.xs};
  flex-wrap: wrap;
`

export const DeleteTaskBtn = styled(Button).attrs(() => ({
  $variant: 'ghost' as const,
  type: 'button' as const,
}))`
  color: ${({ theme }) => theme.colors.danger};

  &:hover:not(:disabled) {
    color: ${({ theme }) => theme.colors.danger};
    background: ${({ theme }) => theme.colors.bg};
  }
`

export const TitleCell = styled.div`
  font-weight: 600;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

export const Muted = styled.div`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.textMuted};
  margin-top: ${({ theme }) => theme.space['2xs']};
`

/** Description under task title: single-line ellipsis + use with title= for native tooltip. */
export const TaskDescEllipsis = styled(Muted)`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

export const FilterBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  width: 100%;
  gap: ${({ theme }) => theme.space.md};
  align-items: flex-end;
  margin-bottom: ${({ theme }) => theme.space.md};
`

export const DesktopFilterBar = styled(FilterBar)`
  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    display: none;
  }
`

/** Mobile-only row: pagination only (filters open from header next to Add task). */
export const MobilePaginationToolbar = styled.div`
  display: none;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    display: flex;
    align-items: flex-end;
    width: 100%;
    margin-bottom: ${({ theme }) => theme.space.md};
    min-width: 0;
  }
`

export const ProjectHeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.sm};
  flex-shrink: 0;
`

export const MobileOnlyHeaderFilter = styled.div`
  display: none;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    display: flex;
    align-items: center;
  }
`

/** Same metrics as primary `Button` (e.g. Add task) so heights match. */
export const MobileFiltersOpenBtn = styled(Button)`
  min-width: 3rem;
  padding: ${({ theme }) => `${theme.space.sm} ${theme.space.sm}`};
  flex-shrink: 0;
  gap: 0.3125rem;

  &:focus-visible {
    outline: none;
    box-shadow: ${({ theme }) =>
      `0 0 0 ${theme.focus.ringSpread} ${theme.colors.focusRing}`};
  }
`

export const MobileFiltersBackdrop = styled.div<{ $visible: boolean }>`
  display: ${({ $visible }) => ($visible ? 'block' : 'none')};
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  z-index: ${({ theme }) => theme.zIndex.modal - 1};
`

export const MobileFiltersPanel = styled.div<{ $visible: boolean }>`
  display: ${({ $visible }) => ($visible ? 'block' : 'none')};
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: ${({ theme }) => theme.zIndex.modal};
  background: ${({ theme }) => theme.colors.surface};
  box-shadow: ${({ theme }) => theme.shadow.md};
  border-radius: 0 0 ${({ theme }) => theme.radii.lg} ${({ theme }) => theme.radii.lg};
  max-height: min(85vh, ${({ theme }) => theme.layout.mobileFiltersMax});
  overflow-y: auto;
`

export const MobileFiltersPanelHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space.md};
  padding: ${({ theme }) => `${theme.space.md} ${theme.space.lg}`};
  border-bottom: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
`

export const MobileFiltersPanelTitle = styled.h2`
  margin: 0;
  font-size: 1.0625rem;
  font-weight: 600;
`

export const MobileFiltersCloseBtn = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  padding: 0;
  border: none;
  border-radius: ${({ theme }) => theme.radii.sm};
  background: transparent;
  color: ${({ theme }) => theme.colors.text};
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.colors.bg};
  }

  &:focus-visible {
    outline: none;
    box-shadow: ${({ theme }) =>
      `0 0 0 ${theme.focus.ringSpread} ${theme.colors.focusRing}`};
  }
`

export const MobilePanelRow = styled.div`
  padding: ${({ theme }) => `${theme.space.md} ${theme.space.lg}`};
  border-bottom: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};

  &:last-of-type {
    border-bottom: none;
  }
`

export const MobilePanelSelect = styled(Select)`
  width: 100%;
  margin-top: ${({ theme }) => theme.space.xs};
`

export const FilterField = styled.div`
  min-width: 8.75rem;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    width: 100%;
    min-width: 0;
  }
`

/** Full-width pagination on small screens; right-aligned flex growth on tablet+. */
export const FilterPaginationSlot = styled.div`
  width: 100%;
  min-width: 0;

  @media (min-width: calc(${({ theme }) => theme.breakpoints.md} + ${({ theme }) => theme.borders.hairline})) {
    width: auto;
    flex: 1 1 12.5rem;
    margin-left: auto;
    display: flex;
    justify-content: flex-end;
    min-width: 0;
  }
`

export const StatusSelect = styled(Select)`
  min-width: 8.75rem;
  padding: ${({ theme }) => `${theme.space.xs} ${theme.space.sm}`};
  font-size: 0.8125rem;
`

export const FilterSkeletonBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  width: 100%;
  gap: ${({ theme }) => theme.space.md};
  align-items: flex-end;
  margin-bottom: ${({ theme }) => theme.space.md};
`

export const FilterSkeletonBarDesktop = styled(FilterSkeletonBar)`
  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    display: none;
  }
`

export const MobileFilterSkeletonRow = styled.div`
  display: none;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    display: flex;
    align-items: flex-end;
    width: 100%;
    margin-bottom: ${({ theme }) => theme.space.md};
    min-width: 0;
  }
`

export const SkelePagination = styled.div`
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.xs};
`

export const SkeleField = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xs};
`

export const TitleSkeletonBlock = styled.div`
  flex: 1;
  min-width: 12.5rem;
`
