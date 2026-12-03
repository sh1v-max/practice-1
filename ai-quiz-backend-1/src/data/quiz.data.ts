// In-memory "database" for quizzes.
// It's just an array living in this module. Node caches modules, so every
// file that imports `quizzes` gets the SAME array. That's what makes it behave
// like a shared store. It resets every time the server restarts.

// A union of string literals: difficulty can only be one of these three values.
export type Difficulty = 'easy' | 'medium' | 'hard'

export type Question = {
  question: string
  options: string[]
  correctIndex: number // position of the right answer inside `options`
}

export type Quiz = {
  id: string // string, because req.params.id is always a string
  topic: string
  difficulty: Difficulty
  questions: Question[]
}

export const quizzes: Quiz[] = [
  {
    id: '1',
    topic: 'JavaScript',
    difficulty: 'easy',
    questions: [
      {
        question: 'Which keyword declares a variable that cannot be reassigned?',
        options: ['var', 'let', 'const', 'static'],
        correctIndex: 2,
      },
      {
        question: 'What does typeof null return?',
        options: ['"null"', '"object"', '"undefined"', '"number"'],
        correctIndex: 1,
      },
    ],
  },
  {
    id: '2',
    topic: 'Node.js',
    difficulty: 'medium',
    questions: [
      {
        question: 'Which module is used to create an HTTP server in Node.js?',
        options: ['fs', 'path', 'http', 'os'],
        correctIndex: 2,
      },
      {
        question: 'What runs callbacks after the call stack is empty?',
        options: ['The event loop', 'The V8 parser', 'npm', 'The garbage collector'],
        correctIndex: 0,
      },
    ],
  },
  {
    id: '3',
    topic: 'HTTP',
    difficulty: 'hard',
    questions: [
      {
        question: 'Which status code means a resource was created?',
        options: ['200', '201', '204', '301'],
        correctIndex: 1,
      },
      {
        question: 'Which method should be idempotent and replace the whole resource?',
        options: ['POST', 'PATCH', 'PUT', 'CONNECT'],
        correctIndex: 2,
      },
    ],
  },
]
