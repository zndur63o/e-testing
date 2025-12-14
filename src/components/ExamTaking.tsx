import { useState, useEffect } from 'react';
import { projectId } from '../utils/supabase/info';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Progress } from './ui/progress';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { 
  Clock, 
  ArrowLeft, 
  ArrowRight, 
  CheckCircle, 
  AlertCircle 
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface ExamTakingProps {
  examId: string;
  accessToken: string;
  onComplete: () => void;
  onExit: () => void;
}

interface Question {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  category: string;
  difficulty: string;
}

interface Exam {
  id: string;
  title: string;
  description: string;
  duration: number;
  passingScore: number;
  questionCount: number;
}

export function ExamTaking({ examId, accessToken, onComplete, onExit }: ExamTakingProps) {
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [examResults, setExamResults] = useState<any>(null);

  useEffect(() => {
    fetchExam();
  }, []);

  useEffect(() => {
    if (timeRemaining <= 0 && exam) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeRemaining, exam]);

  const fetchExam = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-4e557c9f/exams/${examId}`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setExam(data.exam);
        setQuestions(data.questions);
        setTimeRemaining(data.exam.duration * 60); // Convert minutes to seconds
      } else {
        toast.error('Failed to load exam');
        onExit();
      }
    } catch (error) {
      console.error('Error fetching exam:', error);
      toast.error('An error occurred while loading the exam');
      onExit();
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswerSelect = (questionId: string, answerIndex: number) => {
    setAnswers({ ...answers, [questionId]: answerIndex });
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    
    if (!exam) {
      toast.error('Exam data not loaded. Please refresh and try again.');
      return;
    }
    
    const unansweredCount = questions.length - Object.keys(answers).length;
    if (unansweredCount > 0 && !confirm(`You have ${unansweredCount} unanswered questions. Submit anyway?`)) {
      return;
    }

    setIsSubmitting(true);

    try {
      const startTime = exam.duration * 60;
      const timeSpent = startTime - timeRemaining;

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-4e557c9f/exams/${examId}/submit`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            answers,
            timeSpent: Math.floor(timeSpent / 60), // Convert to minutes
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        setExamResults(data.attempt);
        setShowResults(true);
        toast.success('Exam submitted successfully!');
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('Error submitting exam:', errorData);
        toast.error('Failed to submit exam');
      }
    } catch (error) {
      console.error('Error submitting exam:', error);
      toast.error('An error occurred while submitting the exam');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
  const answeredCount = Object.keys(answers).length;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-lg text-slate-600">Loading exam...</p>
      </div>
    );
  }

  if (showResults && examResults) {
    const passed = examResults.score >= exam!.passingScore;
    
    return (
      <div className="min-h-screen bg-slate-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Exam Results</CardTitle>
                <Button variant="outline" onClick={onComplete}>
                  Back to Dashboard
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Score Card */}
                <div className={`p-6 rounded-lg text-center ${passed ? 'bg-green-50' : 'bg-red-50'}`}>
                  <div className={`text-5xl mb-2 ${passed ? 'text-green-600' : 'text-red-600'}`}>
                    {examResults.score.toFixed(1)}%
                  </div>
                  <p className={`text-lg ${passed ? 'text-green-800' : 'text-red-800'}`}>
                    {passed ? 'Congratulations! You passed!' : 'Keep practicing!'}
                  </p>
                  <p className="text-sm text-slate-600 mt-2">
                    {examResults.correctAnswers} out of {examResults.totalQuestions} correct
                  </p>
                </div>

                {/* Detailed Results */}
                <div className="space-y-4">
                  <h3 className="text-lg">Question Review</h3>
                  {examResults.detailedResults.map((result: any, index: number) => (
                    <div 
                      key={index}
                      className={`p-4 rounded-lg border-2 ${
                        result.isCorrect 
                          ? 'border-green-200 bg-green-50' 
                          : 'border-red-200 bg-red-50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {result.isCorrect ? (
                          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-1" />
                        ) : (
                          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-1" />
                        )}
                        <div className="flex-1">
                          <p className="mb-2">
                            <strong>Q{index + 1}:</strong> {result.question}
                          </p>
                          {!result.isCorrect && (
                            <div className="text-sm space-y-1">
                              <p className="text-red-700">
                                Your answer: Option {result.userAnswer + 1}
                              </p>
                              <p className="text-green-700">
                                Correct answer: Option {result.correctAnswer + 1}
                              </p>
                              {result.explanation && (
                                <p className="text-slate-700 mt-2">
                                  <strong>Explanation:</strong> {result.explanation}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg">{exam?.title}</h1>
              <p className="text-sm text-slate-600">
                Question {currentQuestionIndex + 1} of {questions.length}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Clock className={`w-5 h-5 ${timeRemaining < 300 ? 'text-red-600' : 'text-slate-600'}`} />
                <span className={`text-lg ${timeRemaining < 300 ? 'text-red-600' : ''}`}>
                  {formatTime(timeRemaining)}
                </span>
              </div>
              <Button variant="outline" onClick={onExit}>
                Exit
              </Button>
            </div>
          </div>
          <div className="mt-3">
            <Progress value={progress} className="h-2" />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-xl mb-2">{currentQuestion?.question}</CardTitle>
                <div className="flex gap-2">
                  <Badge variant="outline">{currentQuestion?.category}</Badge>
                  <Badge variant="outline">{currentQuestion?.difficulty}</Badge>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={answers[currentQuestion?.id]?.toString()}
              onValueChange={(value) => handleAnswerSelect(currentQuestion.id, parseInt(value))}
            >
              <div className="space-y-3">
                {currentQuestion?.options.map((option, index) => (
                  <div
                    key={index}
                    className={`flex items-start space-x-3 p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                      answers[currentQuestion.id] === index
                        ? 'border-indigo-600 bg-indigo-50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                    onClick={() => handleAnswerSelect(currentQuestion.id, index)}
                  >
                    <RadioGroupItem value={index.toString()} id={`option-${index}`} />
                    <Label htmlFor={`option-${index}`} className="flex-1 cursor-pointer">
                      {option}
                    </Label>
                  </div>
                ))}
              </div>
            </RadioGroup>

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8 pt-6 border-t">
              <Button
                variant="outline"
                onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))}
                disabled={currentQuestionIndex === 0}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Previous
              </Button>

              <div className="text-sm text-slate-600">
                {answeredCount} / {questions.length} answered
              </div>

              {currentQuestionIndex < questions.length - 1 ? (
                <Button
                  onClick={() => setCurrentQuestionIndex(currentQuestionIndex + 1)}
                >
                  Next
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Exam'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Question Navigation Grid */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-sm">Question Navigator</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-10 gap-2">
              {questions.map((q, index) => (
                <button
                  key={q.id}
                  onClick={() => setCurrentQuestionIndex(index)}
                  className={`aspect-square rounded flex items-center justify-center text-sm transition-colors ${
                    index === currentQuestionIndex
                      ? 'bg-indigo-600 text-white'
                      : answers[q.id] !== undefined
                      ? 'bg-green-100 text-green-800 border-2 border-green-300'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {index + 1}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}