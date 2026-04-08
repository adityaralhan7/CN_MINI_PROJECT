const Session = require('../models/Session');
const CN_QUESTIONS = require('../data/cnQuestions');

async function getExamQuestions(req, res) {
  const sanitizedQuestions = CN_QUESTIONS.map((item) => ({
    id: item.id,
    question: item.question,
    options: item.options,
  }));

  return res.status(200).json({
    totalQuestions: sanitizedQuestions.length,
    questions: sanitizedQuestions,
  });
}

async function submitExam(req, res) {
  try {
    const { sessionId, answers } = req.body;

    if (!sessionId || !Array.isArray(answers)) {
      return res.status(400).json({ message: 'sessionId and answers are required' });
    }

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    const answerMap = new Map(answers.map((item) => [item.questionId, item.selectedOption]));

    let score = 0;
    const evaluatedAnswers = CN_QUESTIONS.map((question) => {
      const selectedOption = answerMap.get(question.id) || '';
      const isCorrect = selectedOption === question.correctOption;
      if (isCorrect) score += 1;

      return {
        questionId: question.id,
        question: question.question,
        selectedOption,
        correctOption: question.correctOption,
        isCorrect,
      };
    });

    session.exam = {
      submitted: true,
      submittedAt: new Date(),
      score,
      totalQuestions: CN_QUESTIONS.length,
      answers: evaluatedAnswers,
    };

    await session.save();

    return res.status(200).json({
      message: 'Exam submitted successfully',
      result: {
        score,
        totalQuestions: CN_QUESTIONS.length,
        percentage: Number(((score / CN_QUESTIONS.length) * 100).toFixed(2)),
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to submit exam', error: error.message });
  }
}

module.exports = {
  getExamQuestions,
  submitExam,
};
