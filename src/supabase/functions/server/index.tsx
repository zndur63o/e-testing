import { Hono } from 'npm:hono';
import { cors } from 'npm:hono/cors';
import { logger } from 'npm:hono/logger';
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';
import { seedDemoData } from './seed-data.tsx';

const app = new Hono();

app.use('*', cors());
app.use('*', logger(console.log));

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

// Utility function to generate IDs
const generateId = () => crypto.randomUUID();

// ==================== SEED DATA ROUTE ====================

app.post('/make-server-4e557c9f/seed-demo-data', async (c) => {
  try {
    const result = await seedDemoData();
    return c.json(result);
  } catch (error) {
    console.log('Error seeding demo data:', error);
    return c.json({ error: 'Failed to seed demo data' }, 500);
  }
});

// ==================== AUTH ROUTES ====================

app.post('/make-server-4e557c9f/signup', async (c) => {
  try {
    const { email, password, name } = await c.req.json();

    // Create user in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });

    if (authError) {
      console.log('Error during user signup:', authError);
      return c.json({ error: authError.message }, 400);
    }

    // Store user profile in KV store
    const userId = authData.user.id;
    await kv.set(`user:${userId}`, {
      id: userId,
      email,
      name,
      role: 'student',
      createdAt: new Date().toISOString()
    });

    // Initialize user progress
    await kv.set(`user_progress:${userId}`, {
      userId,
      totalExamsTaken: 0,
      totalQuestionsAnswered: 0,
      averageScore: 0,
      examHistory: []
    });

    return c.json({ success: true, userId });
  } catch (error) {
    console.log('Signup error:', error);
    return c.json({ error: 'Failed to create user' }, 500);
  }
});

app.post('/make-server-4e557c9f/login', async (c) => {
  try {
    const { email, password } = await c.req.json();

    const authSupabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
    );

    const { data, error } = await authSupabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.log('Login error:', error);
      return c.json({ error: error.message }, 401);
    }

    // Get user profile
    const userProfile = await kv.get(`user:${data.user.id}`);

    return c.json({
      accessToken: data.session.access_token,
      user: userProfile
    });
  } catch (error) {
    console.log('Login error:', error);
    return c.json({ error: 'Login failed' }, 500);
  }
});

// ==================== EXAM ROUTES ====================

app.get('/make-server-4e557c9f/exams', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    // Get all exams
    const exams = await kv.getByPrefix('exam:');
    return c.json({ exams });
  } catch (error) {
    console.log('Error fetching exams:', error);
    return c.json({ error: 'Failed to fetch exams' }, 500);
  }
});

app.get('/make-server-4e557c9f/exams/:examId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const examId = c.req.param('examId');
    const exam = await kv.get(`exam:${examId}`);
    
    if (!exam) {
      return c.json({ error: 'Exam not found' }, 404);
    }

    // Get questions for this exam
    const examQuestions = await kv.get(`exam_questions:${examId}`) || [];
    const questions = await Promise.all(
      examQuestions.map(async (qId: string) => await kv.get(`question:${qId}`))
    );

    return c.json({ exam, questions });
  } catch (error) {
    console.log('Error fetching exam:', error);
    return c.json({ error: 'Failed to fetch exam' }, 500);
  }
});

app.post('/make-server-4e557c9f/exams/:examId/submit', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const examId = c.req.param('examId');
    const { answers, timeSpent } = await c.req.json();

    // Get exam and questions
    const exam = await kv.get(`exam:${examId}`);
    const examQuestions = await kv.get(`exam_questions:${examId}`) || [];
    
    // Calculate score
    let correctAnswers = 0;
    const detailedResults = [];

    for (const qId of examQuestions) {
      const question = await kv.get(`question:${qId}`);
      const userAnswer = answers[qId];
      const isCorrect = userAnswer === question.correctAnswer;
      
      if (isCorrect) correctAnswers++;
      
      detailedResults.push({
        questionId: qId,
        question: question.question,
        userAnswer,
        correctAnswer: question.correctAnswer,
        isCorrect,
        explanation: question.explanation
      });
    }

    const score = (correctAnswers / examQuestions.length) * 100;
    const attemptId = generateId();

    // Save exam attempt
    const attempt = {
      id: attemptId,
      userId: user.id,
      examId,
      examTitle: exam.title,
      score,
      correctAnswers,
      totalQuestions: examQuestions.length,
      timeSpent,
      answers,
      detailedResults,
      completedAt: new Date().toISOString()
    };

    await kv.set(`exam_attempt:${user.id}:${examId}:${attemptId}`, attempt);

    // Update user progress
    const progress = await kv.get(`user_progress:${user.id}`) || {
      userId: user.id,
      totalExamsTaken: 0,
      totalQuestionsAnswered: 0,
      averageScore: 0,
      examHistory: []
    };

    progress.totalExamsTaken += 1;
    progress.totalQuestionsAnswered += examQuestions.length;
    progress.examHistory.push({
      examId,
      examTitle: exam.title,
      score,
      completedAt: attempt.completedAt
    });
    
    // Recalculate average score
    const totalScore = progress.examHistory.reduce((sum: number, h: any) => sum + h.score, 0);
    progress.averageScore = totalScore / progress.examHistory.length;

    await kv.set(`user_progress:${user.id}`, progress);

    return c.json({ attempt, score });
  } catch (error) {
    console.log('Error submitting exam:', error);
    return c.json({ error: 'Failed to submit exam' }, 500);
  }
});

// ==================== STUDY MATERIALS ROUTES ====================

app.get('/make-server-4e557c9f/study-materials', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const materials = await kv.getByPrefix('study_material:');
    return c.json({ materials });
  } catch (error) {
    console.log('Error fetching study materials:', error);
    return c.json({ error: 'Failed to fetch study materials' }, 500);
  }
});

app.get('/make-server-4e557c9f/study-materials/:materialId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const materialId = c.req.param('materialId');
    const material = await kv.get(`study_material:${materialId}`);
    
    if (!material) {
      return c.json({ error: 'Material not found' }, 404);
    }

    return c.json({ material });
  } catch (error) {
    console.log('Error fetching study material:', error);
    return c.json({ error: 'Failed to fetch study material' }, 500);
  }
});

// ==================== PERFORMANCE ROUTES ====================

app.get('/make-server-4e557c9f/performance', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const progress = await kv.get(`user_progress:${user.id}`);
    const attempts = await kv.getByPrefix(`exam_attempt:${user.id}:`);

    return c.json({ progress, attempts });
  } catch (error) {
    console.log('Error fetching performance data:', error);
    return c.json({ error: 'Failed to fetch performance data' }, 500);
  }
});

// ==================== ADMIN ROUTES ====================

app.get('/make-server-4e557c9f/admin/users', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    // Check if user is admin
    const userProfile = await kv.get(`user:${user.id}`);
    if (userProfile.role !== 'admin') {
      return c.json({ error: 'Forbidden: Admin access required' }, 403);
    }

    const users = await kv.getByPrefix('user:');
    return c.json({ users });
  } catch (error) {
    console.log('Error fetching users:', error);
    return c.json({ error: 'Failed to fetch users' }, 500);
  }
});

app.post('/make-server-4e557c9f/admin/exams', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const userProfile = await kv.get(`user:${user.id}`);
    if (userProfile.role !== 'admin') {
      return c.json({ error: 'Forbidden: Admin access required' }, 403);
    }

    const { title, description, duration, passingScore, questionIds } = await c.req.json();
    const examId = generateId();

    const exam = {
      id: examId,
      title,
      description,
      duration,
      passingScore,
      questionCount: questionIds.length,
      createdAt: new Date().toISOString(),
      createdBy: user.id
    };

    await kv.set(`exam:${examId}`, exam);
    await kv.set(`exam_questions:${examId}`, questionIds);

    return c.json({ exam });
  } catch (error) {
    console.log('Error creating exam:', error);
    return c.json({ error: 'Failed to create exam' }, 500);
  }
});

app.post('/make-server-4e557c9f/admin/questions', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const userProfile = await kv.get(`user:${user.id}`);
    if (userProfile.role !== 'admin') {
      return c.json({ error: 'Forbidden: Admin access required' }, 403);
    }

    const { question, options, correctAnswer, explanation, category, difficulty } = await c.req.json();
    const questionId = generateId();

    const questionData = {
      id: questionId,
      question,
      options,
      correctAnswer,
      explanation,
      category,
      difficulty,
      createdAt: new Date().toISOString(),
      createdBy: user.id
    };

    await kv.set(`question:${questionId}`, questionData);

    return c.json({ question: questionData });
  } catch (error) {
    console.log('Error creating question:', error);
    return c.json({ error: 'Failed to create question' }, 500);
  }
});

app.get('/make-server-4e557c9f/admin/questions', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const userProfile = await kv.get(`user:${user.id}`);
    if (userProfile.role !== 'admin') {
      return c.json({ error: 'Forbidden: Admin access required' }, 403);
    }

    const questions = await kv.getByPrefix('question:');
    return c.json({ questions });
  } catch (error) {
    console.log('Error fetching questions:', error);
    return c.json({ error: 'Failed to fetch questions' }, 500);
  }
});

app.post('/make-server-4e557c9f/admin/study-materials', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const userProfile = await kv.get(`user:${user.id}`);
    if (userProfile.role !== 'admin') {
      return c.json({ error: 'Forbidden: Admin access required' }, 403);
    }

    const { title, category, content, type } = await c.req.json();
    const materialId = generateId();

    const material = {
      id: materialId,
      title,
      category,
      content,
      type,
      createdAt: new Date().toISOString(),
      createdBy: user.id
    };

    await kv.set(`study_material:${materialId}`, material);

    return c.json({ material });
  } catch (error) {
    console.log('Error creating study material:', error);
    return c.json({ error: 'Failed to create study material' }, 500);
  }
});

app.delete('/make-server-4e557c9f/admin/questions/:questionId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const userProfile = await kv.get(`user:${user.id}`);
    if (userProfile.role !== 'admin') {
      return c.json({ error: 'Forbidden: Admin access required' }, 403);
    }

    const questionId = c.req.param('questionId');
    await kv.del(`question:${questionId}`);

    return c.json({ success: true });
  } catch (error) {
    console.log('Error deleting question:', error);
    return c.json({ error: 'Failed to delete question' }, 500);
  }
});

app.delete('/make-server-4e557c9f/admin/exams/:examId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const userProfile = await kv.get(`user:${user.id}`);
    if (userProfile.role !== 'admin') {
      return c.json({ error: 'Forbidden: Admin access required' }, 403);
    }

    const examId = c.req.param('examId');
    await kv.del(`exam:${examId}`);
    await kv.del(`exam_questions:${examId}`);

    return c.json({ success: true });
  } catch (error) {
    console.log('Error deleting exam:', error);
    return c.json({ error: 'Failed to delete exam' }, 500);
  }
});

Deno.serve(app.fetch);