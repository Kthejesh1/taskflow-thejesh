import styled from 'styled-components'

/** Full viewport width with modest horizontal gutters (1rem → 2rem from tablet up). */
export const Container = styled.div`
  width: 100%;
  max-width: none;
  margin: 0;
  box-sizing: border-box;
  padding: ${({ theme }) => `${theme.space.md} ${theme.space.md}`};

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    padding: ${({ theme }) => `${theme.space.lg} ${theme.space.xl}`};
  }
`
