import { NextResponse } from 'next/server';
import { generateJson } from '@/lib/ai/router';
import { getRequestUser } from '@/lib/supabase/server';
import { FITNESS_SYSTEM } from '@/lib/ai/prompts';

interface FitnessExercise {
  name: string;
  sets: number;
  reps: number;
  weight: string;
  instructions: string;
}

interface FitnessCoach {
  coachTip: string;
  exercises: FitnessExercise[];
}

export async function POST(req: Request) {
  const user = await getRequestUser(req);
  if (!user) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });

  try {
    const { goal, durationMin, intensity } = (await req.json()) as {
      goal?: string;
      durationMin?: number;
      intensity?: string;
    };

    const coach = await generateJson<FitnessCoach>('fitnessCoach', {
      system: FITNESS_SYSTEM,
      messages: [
        {
          role: 'user',
          content: `Maak een workout. Doel: ${goal ?? 'algemene kracht'}. Duur: ${
            durationMin ?? 45
          } minuten. Intensiteit: ${intensity ?? 'gemiddeld'}.`,
        },
      ],
    });

    const { data: workout, error: wErr } = await user.client
      .from('fitness_workouts')
      .insert({ user_id: user.userId, notes: coach.coachTip })
      .select()
      .single();
    if (wErr) throw wErr;

    const rows = (coach.exercises ?? []).map((e) => ({
      workout_id: workout.id,
      exercise_name: e.name,
      sets: Number(e.sets) || 1,
      reps: Number(e.reps) || 1,
    }));
    if (rows.length > 0) {
      const { error: eErr } = await user.client.from('fitness_exercises').insert(rows);
      if (eErr) throw eErr;
    }

    return NextResponse.json({ coach, workoutId: workout.id });
  } catch (error) {
    console.error('fitness route error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}
