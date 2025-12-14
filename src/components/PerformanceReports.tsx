import { useState, useEffect } from 'react';
import { projectId } from '../utils/supabase/info';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import { ArrowLeft, TrendingUp, TrendingDown, Award, Target } from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

interface PerformanceReportsProps {
  userId: string;
  accessToken: string;
  onBack: () => void;
}

interface Progress {
  totalExamsTaken: number;
  totalQuestionsAnswered: number;
  averageScore: number;
  examHistory: Array<{
    examId: string;
    examTitle: string;
    score: number;
    completedAt: string;
  }>;
}

interface ExamAttempt {
  id: string;
  examTitle: string;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  timeSpent: number;
  completedAt: string;
}

export function PerformanceReports({ userId, accessToken, onBack }: PerformanceReportsProps) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchPerformanceData();
  }, []);

  const fetchPerformanceData = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-4e557c9f/performance`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setProgress(data.progress);
        setAttempts(data.attempts || []);
      }
    } catch (error) {
      console.error('Error fetching performance data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBadgeVariant = (score: number): "default" | "secondary" | "destructive" | "outline" => {
    if (score >= 80) return 'default';
    if (score >= 60) return 'secondary';
    return 'destructive';
  };

  // Prepare chart data
  const chartData = progress?.examHistory.map((exam, index) => ({
    name: `Exam ${index + 1}`,
    score: exam.score,
    date: new Date(exam.completedAt).toLocaleDateString()
  })) || [];

  // Calculate statistics
  const recentAttempts = attempts.slice(-5);
  const trend = progress && progress.examHistory.length >= 2
    ? progress.examHistory[progress.examHistory.length - 1].score - 
      progress.examHistory[progress.examHistory.length - 2].score
    : 0;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-lg text-slate-600">Loading performance data...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl text-slate-900 mb-2">Performance Reports</h1>
          <p className="text-slate-600">Track your progress and identify areas for improvement</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <Target className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
                <p className="text-sm text-slate-600">Average Score</p>
                <p className={`text-3xl mt-1 ${getScoreColor(progress?.averageScore || 0)}`}>
                  {progress?.averageScore?.toFixed(1) || 0}%
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <Award className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
                <p className="text-sm text-slate-600">Total Exams</p>
                <p className="text-3xl mt-1">{progress?.totalExamsTaken || 0}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <Award className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
                <p className="text-sm text-slate-600">Questions Answered</p>
                <p className="text-3xl mt-1">{progress?.totalQuestionsAnswered || 0}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                {trend >= 0 ? (
                  <TrendingUp className="w-8 h-8 text-green-600 mx-auto mb-2" />
                ) : (
                  <TrendingDown className="w-8 h-8 text-red-600 mx-auto mb-2" />
                )}
                <p className="text-sm text-slate-600">Recent Trend</p>
                <p className={`text-3xl mt-1 ${trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {trend >= 0 ? '+' : ''}{trend.toFixed(1)}%
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Score Trend Chart */}
        {chartData.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Score Progression</CardTitle>
              <CardDescription>Your exam scores over time</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="score" 
                    stroke="#4f46e5" 
                    strokeWidth={2}
                    name="Score (%)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Recent Exam Attempts */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Exam Attempts</CardTitle>
            <CardDescription>Detailed breakdown of your recent exams</CardDescription>
          </CardHeader>
          <CardContent>
            {recentAttempts.length > 0 ? (
              <div className="space-y-4">
                {recentAttempts.reverse().map((attempt) => (
                  <div 
                    key={attempt.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-50 rounded-lg gap-4"
                  >
                    <div className="flex-1">
                      <h3 className="mb-1">{attempt.examTitle}</h3>
                      <div className="flex flex-wrap gap-2 text-sm text-slate-600">
                        <span>{new Date(attempt.completedAt).toLocaleString()}</span>
                        <span>•</span>
                        <span>
                          {attempt.correctAnswers}/{attempt.totalQuestions} correct
                        </span>
                        <span>•</span>
                        <span>{attempt.timeSpent} minutes</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={getScoreBadgeVariant(attempt.score)}>
                        {attempt.score.toFixed(1)}%
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Award className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <p className="text-slate-600">No exam attempts yet</p>
                <p className="text-sm text-slate-500 mt-1">Complete an exam to see your detailed results</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
