import { useState, useEffect } from 'react';
import { projectId } from '../utils/supabase/info';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface StudyMaterialViewerProps {
  materialId: string;
  accessToken: string;
  onBack: () => void;
}

interface StudyMaterial {
  id: string;
  title: string;
  category: string;
  content: string;
  type: string;
  createdAt: string;
}

export function StudyMaterialViewer({ materialId, accessToken, onBack }: StudyMaterialViewerProps) {
  const [material, setMaterial] = useState<StudyMaterial | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchMaterial();
  }, []);

  const fetchMaterial = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-4e557c9f/study-materials/${materialId}`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setMaterial(data.material);
      } else {
        toast.error('Failed to load study material');
        onBack();
      }
    } catch (error) {
      console.error('Error fetching study material:', error);
      toast.error('An error occurred while loading the material');
      onBack();
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-lg text-slate-600">Loading study material...</p>
      </div>
    );
  }

  if (!material) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <BookOpen className="w-8 h-8 text-indigo-600 flex-shrink-0" />
                <div>
                  <CardTitle className="text-2xl mb-2">{material.title}</CardTitle>
                  <div className="flex gap-2">
                    <Badge>{material.category}</Badge>
                    <Badge variant="outline">{material.type}</Badge>
                  </div>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div 
              className="prose max-w-none"
              dangerouslySetInnerHTML={{ __html: material.content.replace(/\n/g, '<br/>') }}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
