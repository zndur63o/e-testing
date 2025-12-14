import { useState, useEffect } from 'react';
import { projectId } from '../utils/supabase/info';
import { User } from '../App';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { 
  BookOpen, 
  ClipboardList, 
  TrendingUp, 
  LogOut, 
  Clock,
  Target,
  Award
} from 'lucide-react';

interface StudentDashboardProps {
  user: User;
  accessToken: string;
  onLogout: () => void;
  onStartExam: (examId: string) => void;
  onViewMaterial: (materialId: string) => void;
  onViewPerformance: () => void;
}

interface Exam {
  id: string;
  title: string;
  description: string;
  duration: number;
  passingScore: number;
  questionCount: number;
}

interface StudyMaterial {
  id: string;
  title: string;
  category: string;
  type: string;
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

export function StudentDashboard({
  user,
  accessToken,
  onLogout,
  onStartExam,
  onViewMaterial,
  onViewPerformance
}: StudentDashboardProps) {
  const [exams, setExams] = useState<Exam[]>([]);
  const [studyMaterials, setStudyMaterials] = useState<StudyMaterial[]>([]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      // Fetch exams
      const examsResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-4e557c9f/exams`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );
      if (examsResponse.ok) {
        const examsData = await examsResponse.json();
        setExams(examsData.exams || []);
      }

      // Fetch study materials
      const materialsResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-4e557c9f/study-materials`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );
      if (materialsResponse.ok) {
        const materialsData = await materialsResponse.json();
        setStudyMaterials(materialsData.materials || []);
      }

      // Fetch progress
      const progressResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-4e557c9f/performance`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );
      if (progressResponse.ok) {
        const progressData = await progressResponse.json();
        setProgress(progressData.progress);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getDifficultyColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-indigo-600 p-2 rounded-lg">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl text-slate-900">Revalida Prep</h1>
                <p className="text-sm text-slate-600">Welcome, {user.name}</p>
              </div>
            </div>
            <Button variant="outline" onClick={onLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600">Exams Completed</p>
                  <p className="text-3xl mt-1">{progress?.totalExamsTaken || 0}</p>
                </div>
                <ClipboardList className="w-10 h-10 text-indigo-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600">Average Score</p>
                  <p className={`text-3xl mt-1 ${getDifficultyColor(progress?.averageScore || 0)}`}>
                    {progress?.averageScore?.toFixed(1) || 0}%
                  </p>
                </div>
                <Target className="w-10 h-10 text-indigo-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600">Questions Answered</p>
                  <p className="text-3xl mt-1">{progress?.totalQuestionsAnswered || 0}</p>
                </div>
                <Award className="w-10 h-10 text-indigo-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="exams" className="w-full">
          <TabsList>
            <TabsTrigger value="exams">Available Exams</TabsTrigger>
            <TabsTrigger value="materials">Study Materials</TabsTrigger>
            <TabsTrigger value="progress">My Progress</TabsTrigger>
          </TabsList>

          <TabsContent value="exams" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {isLoading ? (
                <p className="text-slate-600">Loading exams...</p>
              ) : exams.length === 0 ? (
                <Card className="col-span-full">
                  <CardContent className="pt-6 text-center">
                    <ClipboardList className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                    <p className="text-slate-600">No exams available yet</p>
                    <p className="text-sm text-slate-500 mt-1">Check back later for new exams</p>
                  </CardContent>
                </Card>
              ) : (
                exams.map((exam) => (
                  <Card key={exam.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <CardTitle>{exam.title}</CardTitle>
                      <CardDescription>{exam.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-600">Questions:</span>
                          <Badge variant="secondary">{exam.questionCount}</Badge>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-600">Duration:</span>
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            <span>{exam.duration} min</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-600">Passing Score:</span>
                          <span>{exam.passingScore}%</span>
                        </div>
                        <Button 
                          className="w-full mt-4" 
                          onClick={() => onStartExam(exam.id)}
                        >
                          Start Exam
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="materials" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {isLoading ? (
                <p className="text-slate-600">Loading materials...</p>
              ) : studyMaterials.length === 0 ? (
                <Card className="col-span-full">
                  <CardContent className="pt-6 text-center">
                    <BookOpen className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                    <p className="text-slate-600">No study materials available yet</p>
                    <p className="text-sm text-slate-500 mt-1">Check back later for new materials</p>
                  </CardContent>
                </Card>
              ) : (
                studyMaterials.map((material) => (
                  <Card key={material.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-lg">{material.title}</CardTitle>
                          <CardDescription>{material.category}</CardDescription>
                        </div>
                        <Badge>{material.type}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={() => onViewMaterial(material.id)}
                      >
                        View Material
                      </Button>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="progress" className="mt-6">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Recent Exam History</CardTitle>
                  <CardDescription>Your performance on recent exams</CardDescription>
                </CardHeader>
                <CardContent>
                  {progress && progress.examHistory.length > 0 ? (
                    <div className="space-y-4">
                      {progress.examHistory.slice(-5).reverse().map((exam, index) => (
                        <div key={index} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                          <div className="flex-1">
                            <p className="text-sm">{exam.examTitle}</p>
                            <p className="text-xs text-slate-500">
                              {new Date(exam.completedAt).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className={`text-lg ${getDifficultyColor(exam.score)}`}>
                              {exam.score.toFixed(1)}%
                            </p>
                          </div>
                        </div>
                      ))}
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={onViewPerformance}
                      >
                        <TrendingUp className="w-4 h-4 mr-2" />
                        View Detailed Reports
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <TrendingUp className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                      <p className="text-slate-600">No exam history yet</p>
                      <p className="text-sm text-slate-500 mt-1">Complete an exam to see your progress</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
