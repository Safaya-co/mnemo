import type { SupabaseClient } from './client';
import type {
  MockExam,
  MockExamAttempt,
  MockExamQuestion,
} from '../types/index';

export async function getMockExam(
  client: SupabaseClient,
  examId: string,
): Promise<(MockExam & { questions: MockExamQuestion[] }) | null> {
  const { data: exam, error } = await client
    .from('mock_exams')
    .select('*')
    .eq('id', examId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw error;
  }

  const { data: questions, error: qError } = await client
    .from('mock_exam_questions')
    .select('*')
    .eq('exam_id', examId)
    .order('position', { ascending: true });

  if (qError) throw qError;

  return {
    ...(exam as MockExam),
    questions: (questions ?? []) as MockExamQuestion[],
  };
}

export async function listMockExams(
  client: SupabaseClient,
  userId: string,
): Promise<MockExam[]> {
  const { data, error } = await client
    .from('mock_exams')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as MockExam[];
}

export async function createMockExamAttempt(
  client: SupabaseClient,
  examId: string,
  userId: string,
): Promise<MockExamAttempt> {
  const { data, error } = await client
    .from('mock_exam_attempts')
    .insert({ exam_id: examId, user_id: userId })
    .select()
    .single();

  if (error) throw error;
  return data as MockExamAttempt;
}

export async function getMockExamAttempt(
  client: SupabaseClient,
  attemptId: string,
): Promise<MockExamAttempt | null> {
  const { data, error } = await client
    .from('mock_exam_attempts')
    .select('*')
    .eq('id', attemptId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw error;
  }
  return data as MockExamAttempt;
}
