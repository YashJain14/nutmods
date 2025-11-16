export {}

declare global {
  interface CustomJwtSessionClaims {
    metadata: {
      onboardingComplete?: boolean
      name?: string
      year?: number
      major?: string
    }
  }
}

