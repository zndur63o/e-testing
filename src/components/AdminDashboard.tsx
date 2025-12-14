import { useState, useEffect } from 'react';
import { projectId } from '../utils/supabase/info';
import { User } from '../App';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { 
  LogOut, 
  Users, 
  ClipboardList, 
  BookOpen, 
  Plus,
  Trash2,
  Shield
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface AdminDashboardProps {
  user: User;
  accessToken: string;
  onLogout: () => void;
}

interface Question {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  category: string;
  difficulty: string;
  createdAt: string;
}

interface Exam {
  id: string;
  title: string;
  description: string;
  duration: number;
  passingScore: number;
  questionCount: number;
  createdAt: string;
}

interface StudyMaterial {
  id: string;
  title: string;
  category: string;
  content: string;
  type: string;
  createdAt: string;
}

export function AdminDashboard({ user, accessToken, onLogout }: AdminDashboardProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [studyMaterials, setStudyMaterials] = useState<StudyMaterial[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Question form state
  const [newQuestion, setNewQuestion] = useState({
    question: '',
    option1: '',
    option2: '',
    option3: '',
    option4: '',
    correctAnswer: 0,
    explanation: '',
    category: 'General Medicine',
    difficulty: 'Medium'
  });

  // Exam form state
  const [newExam, setNewExam] = useState({
    title: '',
    description: '',
    duration: 60,
    passingScore: 70,
    selectedQuestions: [] as string[]
  });

  // Study material form state
  const [newMaterial, setNewMaterial] = useState({
    title: '',
    category: 'General Medicine',
    content: '',
    type: 'Article'
  });

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setIsLoading(true);
    try {
      // Fetch users
      const usersResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-4e557c9f/admin/users`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );
      if (usersResponse.ok) {
        const usersData = await usersResponse.json();
        setUsers(usersData.users || []);
      }

      // Fetch questions
      const questionsResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-4e557c9f/admin/questions`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );
      if (questionsResponse.ok) {
        const questionsData = await questionsResponse.json();
        setQuestions(questionsData.questions || []);
      }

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
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();

    const options = [
      newQuestion.option1,
      newQuestion.option2,
      newQuestion.option3,
      newQuestion.option4
    ];

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-4e557c9f/admin/questions`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            question: newQuestion.question,
            options,
            correctAnswer: newQuestion.correctAnswer,
            explanation: newQuestion.explanation,
            category: newQuestion.category,
            difficulty: newQuestion.difficulty
          }),
        }
      );

      if (response.ok) {
        toast.success('Question created successfully!');
        setNewQuestion({
          question: '',
          option1: '',
          option2: '',
          option3: '',
          option4: '',
          correctAnswer: 0,
          explanation: '',
          category: 'General Medicine',
          difficulty: 'Medium'
        });
        fetchAllData();
      } else {
        toast.error('Failed to create question');
      }
    } catch (error) {
      console.error('Error creating question:', error);
      toast.error('An error occurred');
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!confirm('Are you sure you want to delete this question?')) return;

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-4e557c9f/admin/questions/${questionId}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      if (response.ok) {
        toast.success('Question deleted successfully!');
        fetchAllData();
      } else {
        toast.error('Failed to delete question');
      }
    } catch (error) {
      console.error('Error deleting question:', error);
      toast.error('An error occurred');
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newExam.selectedQuestions.length === 0) {
      toast.error('Please select at least one question');
      return;
    }

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-4e557c9f/admin/exams`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: newExam.title,
            description: newExam.description,
            duration: newExam.duration,
            passingScore: newExam.passingScore,
            questionIds: newExam.selectedQuestions
          }),
        }
      );

      if (response.ok) {
        toast.success('Exam created successfully!');
        setNewExam({
          title: '',
          description: '',
          duration: 60,
          passingScore: 70,
          selectedQuestions: []
        });
        fetchAllData();
      } else {
        toast.error('Failed to create exam');
      }
    } catch (error) {
      console.error('Error creating exam:', error);
      toast.error('An error occurred');
    }
  };

  const handleDeleteExam = async (examId: string) => {
    if (!confirm('Are you sure you want to delete this exam?')) return;

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-4e557c9f/admin/exams/${examId}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      if (response.ok) {
        toast.success('Exam deleted successfully!');
        fetchAllData();
      } else {
        toast.error('Failed to delete exam');
      }
    } catch (error) {
      console.error('Error deleting exam:', error);
      toast.error('An error occurred');
    }
  };

  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-4e557c9f/admin/study-materials`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(newMaterial),
        }
      );

      if (response.ok) {
        toast.success('Study material created successfully!');
        setNewMaterial({
          title: '',
          category: 'General Medicine',
          content: '',
          type: 'Article'
        });
        fetchAllData();
      } else {
        toast.error('Failed to create study material');
      }
    } catch (error) {
      console.error('Error creating study material:', error);
      toast.error('An error occurred');
    }
  };

  const toggleQuestionSelection = (questionId: string) => {
    setNewExam(prev => ({
      ...prev,
      selectedQuestions: prev.selectedQuestions.includes(questionId)
        ? prev.selectedQuestions.filter(id => id !== questionId)
        : [...prev.selectedQuestions, questionId]
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-indigo-600 p-2 rounded-lg">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl text-slate-900">Admin Dashboard</h1>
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
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600">Total Users</p>
                  <p className="text-3xl mt-1">{users.length}</p>
                </div>
                <Users className="w-10 h-10 text-indigo-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600">Total Exams</p>
                  <p className="text-3xl mt-1">{exams.length}</p>
                </div>
                <ClipboardList className="w-10 h-10 text-indigo-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600">Total Questions</p>
                  <p className="text-3xl mt-1">{questions.length}</p>
                </div>
                <BookOpen className="w-10 h-10 text-indigo-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600">Study Materials</p>
                  <p className="text-3xl mt-1">{studyMaterials.length}</p>
                </div>
                <BookOpen className="w-10 h-10 text-indigo-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="users" className="w-full">
          <TabsList>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="questions">Questions</TabsTrigger>
            <TabsTrigger value="exams">Exams</TabsTrigger>
            <TabsTrigger value="materials">Study Materials</TabsTrigger>
          </TabsList>

          {/* Users Tab */}
          <TabsContent value="users" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Registered Users</CardTitle>
                <CardDescription>Manage platform users</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {users.map((u) => (
                    <div key={u.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                      <div>
                        <p className="text-sm">{u.name}</p>
                        <p className="text-xs text-slate-600">{u.email}</p>
                      </div>
                      <Badge variant={u.role === 'admin' ? 'default' : 'secondary'}>
                        {u.role}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Questions Tab */}
          <TabsContent value="questions" className="mt-6 space-y-6">
            {/* Create Question Form */}
            <Card>
              <CardHeader>
                <CardTitle>Create New Question</CardTitle>
                <CardDescription>Add a new question to the question bank</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateQuestion} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="question">Question</Label>
                    <Textarea
                      id="question"
                      value={newQuestion.question}
                      onChange={(e) => setNewQuestion({ ...newQuestion, question: e.target.value })}
                      required
                      rows={3}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="option1">Option 1</Label>
                      <Input
                        id="option1"
                        value={newQuestion.option1}
                        onChange={(e) => setNewQuestion({ ...newQuestion, option1: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="option2">Option 2</Label>
                      <Input
                        id="option2"
                        value={newQuestion.option2}
                        onChange={(e) => setNewQuestion({ ...newQuestion, option2: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="option3">Option 3</Label>
                      <Input
                        id="option3"
                        value={newQuestion.option3}
                        onChange={(e) => setNewQuestion({ ...newQuestion, option3: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="option4">Option 4</Label>
                      <Input
                        id="option4"
                        value={newQuestion.option4}
                        onChange={(e) => setNewQuestion({ ...newQuestion, option4: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="correctAnswer">Correct Answer</Label>
                      <Select
                        value={newQuestion.correctAnswer.toString()}
                        onValueChange={(value) => setNewQuestion({ ...newQuestion, correctAnswer: parseInt(value) })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="0">Option 1</SelectItem>
                          <SelectItem value="1">Option 2</SelectItem>
                          <SelectItem value="2">Option 3</SelectItem>
                          <SelectItem value="3">Option 4</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="category">Category</Label>
                      <Select
                        value={newQuestion.category}
                        onValueChange={(value) => setNewQuestion({ ...newQuestion, category: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="General Medicine">General Medicine</SelectItem>
                          <SelectItem value="Surgery">Surgery</SelectItem>
                          <SelectItem value="Pediatrics">Pediatrics</SelectItem>
                          <SelectItem value="Obstetrics & Gynecology">Obstetrics & Gynecology</SelectItem>
                          <SelectItem value="Internal Medicine">Internal Medicine</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="difficulty">Difficulty</Label>
                      <Select
                        value={newQuestion.difficulty}
                        onValueChange={(value) => setNewQuestion({ ...newQuestion, difficulty: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Easy">Easy</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="Hard">Hard</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="explanation">Explanation</Label>
                    <Textarea
                      id="explanation"
                      value={newQuestion.explanation}
                      onChange={(e) => setNewQuestion({ ...newQuestion, explanation: e.target.value })}
                      rows={2}
                    />
                  </div>

                  <Button type="submit">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Question
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Questions List */}
            <Card>
              <CardHeader>
                <CardTitle>Question Bank ({questions.length})</CardTitle>
                <CardDescription>Manage existing questions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {questions.map((q) => (
                    <div key={q.id} className="p-4 bg-slate-50 rounded-lg">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="text-sm mb-2">{q.question}</p>
                          <div className="flex gap-2">
                            <Badge variant="outline">{q.category}</Badge>
                            <Badge variant="outline">{q.difficulty}</Badge>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteQuestion(q.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Exams Tab */}
          <TabsContent value="exams" className="mt-6 space-y-6">
            {/* Create Exam Form */}
            <Card>
              <CardHeader>
                <CardTitle>Create New Exam</CardTitle>
                <CardDescription>Combine questions to create an exam</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateExam} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="exam-title">Exam Title</Label>
                    <Input
                      id="exam-title"
                      value={newExam.title}
                      onChange={(e) => setNewExam({ ...newExam, title: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="exam-description">Description</Label>
                    <Textarea
                      id="exam-description"
                      value={newExam.description}
                      onChange={(e) => setNewExam({ ...newExam, description: e.target.value })}
                      required
                      rows={2}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="duration">Duration (minutes)</Label>
                      <Input
                        id="duration"
                        type="number"
                        value={newExam.duration}
                        onChange={(e) => setNewExam({ ...newExam, duration: parseInt(e.target.value) })}
                        required
                        min="1"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="passing-score">Passing Score (%)</Label>
                      <Input
                        id="passing-score"
                        type="number"
                        value={newExam.passingScore}
                        onChange={(e) => setNewExam({ ...newExam, passingScore: parseInt(e.target.value) })}
                        required
                        min="0"
                        max="100"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Select Questions ({newExam.selectedQuestions.length} selected)</Label>
                    <div className="max-h-64 overflow-y-auto border rounded-lg p-4 space-y-2">
                      {questions.map((q) => (
                        <div
                          key={q.id}
                          className={`p-3 rounded cursor-pointer transition-colors ${
                            newExam.selectedQuestions.includes(q.id)
                              ? 'bg-indigo-50 border-2 border-indigo-600'
                              : 'bg-slate-50 hover:bg-slate-100'
                          }`}
                          onClick={() => toggleQuestionSelection(q.id)}
                        >
                          <p className="text-sm">{q.question}</p>
                          <div className="flex gap-2 mt-1">
                            <Badge variant="outline">{q.category}</Badge>
                            <Badge variant="outline">{q.difficulty}</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Button type="submit">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Exam
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Exams List */}
            <Card>
              <CardHeader>
                <CardTitle>Existing Exams ({exams.length})</CardTitle>
                <CardDescription>Manage existing exams</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {exams.map((exam) => (
                    <div key={exam.id} className="p-4 bg-slate-50 rounded-lg">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="mb-1">{exam.title}</p>
                          <p className="text-sm text-slate-600 mb-2">{exam.description}</p>
                          <div className="flex gap-2 text-sm text-slate-600">
                            <span>{exam.questionCount} questions</span>
                            <span>•</span>
                            <span>{exam.duration} min</span>
                            <span>•</span>
                            <span>{exam.passingScore}% passing</span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteExam(exam.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Study Materials Tab */}
          <TabsContent value="materials" className="mt-6 space-y-6">
            {/* Create Material Form */}
            <Card>
              <CardHeader>
                <CardTitle>Create Study Material</CardTitle>
                <CardDescription>Add new study materials for students</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateMaterial} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="material-title">Title</Label>
                    <Input
                      id="material-title"
                      value={newMaterial.title}
                      onChange={(e) => setNewMaterial({ ...newMaterial, title: e.target.value })}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="material-category">Category</Label>
                      <Select
                        value={newMaterial.category}
                        onValueChange={(value) => setNewMaterial({ ...newMaterial, category: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="General Medicine">General Medicine</SelectItem>
                          <SelectItem value="Surgery">Surgery</SelectItem>
                          <SelectItem value="Pediatrics">Pediatrics</SelectItem>
                          <SelectItem value="Obstetrics & Gynecology">Obstetrics & Gynecology</SelectItem>
                          <SelectItem value="Internal Medicine">Internal Medicine</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="material-type">Type</Label>
                      <Select
                        value={newMaterial.type}
                        onValueChange={(value) => setNewMaterial({ ...newMaterial, type: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Article">Article</SelectItem>
                          <SelectItem value="Guide">Guide</SelectItem>
                          <SelectItem value="Reference">Reference</SelectItem>
                          <SelectItem value="Tutorial">Tutorial</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="material-content">Content</Label>
                    <Textarea
                      id="material-content"
                      value={newMaterial.content}
                      onChange={(e) => setNewMaterial({ ...newMaterial, content: e.target.value })}
                      required
                      rows={10}
                    />
                  </div>

                  <Button type="submit">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Material
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Materials List */}
            <Card>
              <CardHeader>
                <CardTitle>Study Materials ({studyMaterials.length})</CardTitle>
                <CardDescription>Manage existing study materials</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {studyMaterials.map((material) => (
                    <div key={material.id} className="p-4 bg-slate-50 rounded-lg">
                      <p className="mb-1">{material.title}</p>
                      <div className="flex gap-2">
                        <Badge variant="outline">{material.category}</Badge>
                        <Badge variant="outline">{material.type}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
