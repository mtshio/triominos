import '@testing-library/jest-dom/vitest'

// jsdom does not implement scrolling (pure node test files have no window).
if (typeof window !== 'undefined') window.scrollTo = () => {}
