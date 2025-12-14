import { useState } from 'react';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { BookOpen, CheckCircle, Loader2 } from 'lucide-react';

interface InitialSetupProps {
  onComplete: () => void;
}

export function InitialSetup({ onComplete }: InitialSetupProps) {
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedingComplete, setSeedingComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSeedData = async () => {
    setIsSeeding(true);
    setError(null);

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-4e557c9f/seed-demo-data`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (response.ok) {
        setSeedingComplete(true);
        setTimeout(() => {
          onComplete();
        }, 2000);
      } else {
        setError('Failed to seed demo data');
      }
    } catch (err) {
      console.error('Error seeding data:', err);
      setError('An error occurred while seeding data');
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-indigo-600 p-4 rounded-xl">
              <BookOpen className="w-10 h-10 text-white" />
            </div>
          </div>
          <CardTitle>Welcome to Revalida Prep</CardTitle>
          <CardDescription>
            Let's set up your platform with demo content
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {seedingComplete ? (
            <div className="text-center py-8">
              <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
              <p className="text-lg text-slate-900 mb-2">Setup Complete!</p>
              <p className="text-sm text-slate-600">Redirecting you to the login page...</p>
            </div>
          ) : (
            <>
              <div className="bg-blue-50 p-4 rounded-lg space-y-2 text-sm">
                <p className="text-slate-700">The demo setup will create:</p>
                <ul className="list-disc list-inside text-slate-600 space-y-1 ml-2">
                  <li>Admin account (admin@revalida.com / admin123)</li>
                  <li>10 sample medical questions</li>
                  <li>2 practice exams</li>
                  <li>3 study materials</li>
                </ul>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 p-4 rounded-lg">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}

              <Button
                onClick={handleSeedData}
                disabled={isSeeding}
                className="w-full"
                size="lg"
              >
                {isSeeding ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Setting up...
                  </>
                ) : (
                  'Initialize Platform'
                )}
              </Button>

              <Button
                variant="outline"
                onClick={onComplete}
                className="w-full"
              >
                Skip (Use empty platform)
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
