# Testing Guide for ModConnect

## ✅ Test Results

**All tests passing!**

```
Test Suites: 6 passed, 6 total
Tests:       97 passed, 97 total
Time:        ~1.0 seconds
```

## Test Stack

- **Jest**: Test runner and assertion library
- **React Testing Library**: For testing React components
- **@testing-library/jest-dom**: Additional matchers for DOM testing
- **@testing-library/user-event**: For simulating user interactions

## Running Tests

```bash
# Run tests in watch mode (interactive)
npm test

# Run tests once (CI mode)
npm run test:ci

# Run tests with coverage report
npm run test:coverage
```

## Test Structure

```
code/
├── __tests__/                    # All test files
│   ├── lib/                      # Tests for utility functions and logic
│   │   ├── utils.test.ts         # cn() utility (8 tests)
│   │   ├── moderation.test.ts    # AI moderation (15 tests)
│   │   └── timetable-utils.test.ts # Timetable algorithms (38 tests)
│   └── components/               # Tests for React components
│       ├── forum/
│       │   ├── VoteButtons.test.tsx      # Voting component (20 tests)
│       │   └── ThreadCard.test.tsx       # Thread cards (16 tests)
│       └── timetable/
│           └── GroupTimetableGrid.test.tsx # Group timetable (16 tests)
├── jest.config.js                # Jest configuration
└── jest.setup.js                 # Jest setup (imports jest-dom)
```

## What's Tested

### ✅ Utility Functions (8 tests)
**File**: `__tests__/lib/utils.test.ts`
- `cn()` function for merging Tailwind classes
- Conditional class handling
- Array and object inputs
- Conflicting class resolution

### ✅ Moderation Logic (15 tests)
**File**: `__tests__/lib/moderation.test.ts`
- Content approval for acceptable academic content
- Content blocking for personal attacks, threats, hate speech
- Proper handling of API failures (fail-open behavior)
- Thread moderation with title + content combination

### ✅ Timetable Algorithms (38 tests) 🆕
**File**: `__tests__/lib/timetable-utils.test.ts`

**Time Parsing** (3 tests):
- Parse time strings like "0930-1120" to minutes
- Handle early morning and evening times
- Convert to minutes from midnight

**Time Slot Overlap Detection** (9 tests):
- Complete overlap detection
- Partial overlap (slot1 before slot2, slot2 before slot1)
- Container overlap (one slot completely contains another)
- No overlap scenarios (touching endpoints, separate slots)
- Edge cases (1 minute overlap, 1 minute gap)

**Index Conflict Detection** (8 tests):
- Detect conflicts when classes overlap on same day
- Handle classes on different days (no conflict)
- Handle classes on same day but different times
- Multiple classes per index
- Real NTU course schedule examples
- Empty classes array

**Common Course Scheduling** (2 tests):
- Identify common courses taken by multiple members
- Prioritize common courses for assignment

### ✅ VoteButtons Component (20 tests)
**File**: `__tests__/components/forum/VoteButtons.test.tsx`
- Rendering vote counts correctly
- Highlighting active votes
- Calling callbacks on click
- Optimistic UI updates
- Vote toggling (remove vote)
- Vote changing (upvote → downvote)
- Error handling and reversion
- Loading states
- Horizontal/vertical layouts

### ✅ ThreadCard Component (16 tests)
**File**: `__tests__/components/forum/ThreadCard.test.tsx`
- Rendering thread information
- Displaying badges, tags, attachments
- Vote functionality
- Save/bookmark functionality
- Share functionality (clipboard)
- Edit/delete for thread authors only
- Different thread types (discussion, notes, question, review)
- Forum type handling (course vs professor)

### ✅ GroupTimetableGrid Component (16 tests) 🆕
**File**: `__tests__/components/timetable/GroupTimetableGrid.test.tsx`

**Component Rendering** (6 tests):
- Render timetable grid with days
- Display course information
- Handle empty courses
- Different day schedules
- Saturday classes
- Grid structure integrity

**Helper Functions** (10 tests):
- `classOverlapsSlot`: Detect class/slot overlap
- `calculateRowSpan`: Calculate how many slots a class spans
- `formatTimeSlot`: Format time for display
- Edge cases and multi-hour classes

## Test Coverage Summary

### Tested Features
- ✅ Pure utility functions (cn() class merging)
- ✅ Component rendering and user interactions
- ✅ Optimistic updates and error handling
- ✅ Mocked external dependencies (Groq API)
- ✅ Authorization logic (edit/delete for authors only)
- ✅ User interaction flows (voting, saving, sharing)
- ✅ **Timetable conflict detection algorithms** 🆕
- ✅ **Group timetable scheduling logic** 🆕
- ✅ **Time slot parsing and overlap detection** 🆕

### Not Covered (Can be added later)
- API routes (requires request/response mocking)
- Server actions (requires database mocking)
- E2E flows (requires Playwright)
- Integration tests

## Key Timetable Test Cases

### Critical Algorithms Tested

1. **Time Slot Overlap**: Tests the core algorithm that determines if two time slots conflict
   ```typescript
   timeSlotsOverlap("0930-1120", "1030-1220") // true (overlap)
   timeSlotsOverlap("0930-1030", "1030-1130") // false (touching)
   ```

2. **Index Conflict Detection**: Verifies that course index conflicts are detected correctly
   ```typescript
   // Detects when two indexes have overlapping classes on same day
   indexesConflict(index1, index2) // returns true/false
   ```

3. **Common Course Identification**: Tests the logic for finding courses taken by multiple group members
   ```typescript
   // Identifies CZ2004 as common course if 2+ members take it
   ```

4. **Row Span Calculation**: Verifies correct grid layout for multi-hour classes
   ```typescript
   calculateRowSpan("0930-1220", startIndex) // returns 3 slots
   ```

## Writing New Tests

### Testing a Component

```typescript
import { render, screen, fireEvent } from '@testing-library/react'
import MyComponent from '@/components/MyComponent'

describe('MyComponent', () => {
  it('should render correctly', () => {
    render(<MyComponent />)
    expect(screen.getByText('Hello')).toBeInTheDocument()
  })

  it('should handle clicks', () => {
    const mockOnClick = jest.fn()
    render(<MyComponent onClick={mockOnClick} />)

    fireEvent.click(screen.getByRole('button'))
    expect(mockOnClick).toHaveBeenCalled()
  })
})
```

### Testing Algorithm Logic

```typescript
describe('Algorithm Name', () => {
  it('should handle edge case', () => {
    const result = myAlgorithm(input)
    expect(result).toBe(expectedOutput)
  })

  it('should handle typical case', () => {
    const result = myAlgorithm(normalInput)
    expect(result).toMatchObject({ key: value })
  })
})
```

## Best Practices

1. **Arrange-Act-Assert**: Structure tests clearly
2. **Use semantic queries**: Prefer `getByRole`, `getByLabelText` over `getByTestId`
3. **Test user behavior**: Test what users see and do, not implementation details
4. **Mock external dependencies**: Don't make real API calls in unit tests
5. **Test edge cases**: Empty arrays, null values, boundary conditions
6. **Test algorithms thoroughly**: Time parsing, conflict detection need comprehensive coverage

## Debugging Tests

```bash
# Run specific test file
npm test -- __tests__/lib/timetable-utils.test.ts

# Run tests matching pattern
npm test -- --testNamePattern="time slot"

# Run with verbose output
npm test -- --verbose
```

## CI Integration

Tests are configured to run in CI mode with:
```bash
npm run test:ci
```

This runs once without watch mode and is suitable for:
- GitHub Actions
- GitLab CI
- Jenkins
- Other CI/CD pipelines

## Next Steps

To expand test coverage:

1. **Add API Route Tests**: Use `node-mocks-http` to mock request/response
2. **Add Server Action Tests**: Mock MongoDB with `mongodb-memory-server`
3. **Add E2E Tests**: Use Playwright for complete user flows
4. **Test Timetable Generation**: Full integration test with mock database
5. **Test Group Creation Flow**: End-to-end group timetable creation

## Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)
- [Algorithm Testing Patterns](https://kentcdodds.com/blog/unit-vs-integration-vs-e2e-tests)

---

**Last Updated**: October 7, 2025
