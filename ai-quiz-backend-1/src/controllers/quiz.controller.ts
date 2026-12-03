import type { Request, Response } from 'express'

export const getAllQuizzes = (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'fetching all quizzes',
  })
}

// GET /api/quizzes/123
export const getQuizById = (req: Request, res: Response) => {
  const quizId = req.params.id
  // extract the id from the url

  res.status(200).json({
    success: true,
    message: 'fetching quiz by ID',
    quizId,
  })
}

// GET /api/quizzes?difficulty=easy
export const filterQuizzes = (req: Request, res: Response) => {
  const difficulty = req.query.difficulty

  res.status(200).json({
    success: true,
    message: "filtering quizzes",
    difficulty
  })
}

export const createQuiz = (req: Request, res: Response) => {
  const { topic, difficulty } = req.body
  
  res.status(201).json({
    success: true,
    message: "quiz creation requested",
    topic,
    difficulty
  })
}

// 1xx, Informational, Request received; processing continues
// 2xx, Success, Request was successful
// 3xx, Redirection, Further action or redirection required
// 4xx, Client Error, Something is wrong with the request
// 5xx, Server Error, Something went wrong on the server

// 200: request was successful
// 201: req was successful and a new resource was created
// 400: bad request
// 401: unauthorized
// 403: forbidden
// 404: not found
// 500: internal server error