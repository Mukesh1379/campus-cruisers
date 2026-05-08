'use client';

import { useAdminStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

export default function FeedbackPage() {
  const { feedbacks, updateFeedback } = useAdminStore();
  const { toast } = useToast();

  const handleReadToggle = (feedbackId: string, isRead: boolean) => {
    const feedback = feedbacks.find(f => f.id === feedbackId);
    if(feedback) {
        updateFeedback({ ...feedback, isRead });
        toast({
            title: isRead ? "Marked as Read" : "Marked as Unread",
            description: "The feedback status has been updated.",
        });
    }
  };
  
  const sortedFeedbacks = [...feedbacks].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div>
      <h1 className="text-3xl font-bold font-headline mb-6">Student Feedback</h1>
      
      {sortedFeedbacks.length > 0 ? (
        <div className="space-y-4">
          {sortedFeedbacks.map((feedback) => (
            <Card key={feedback.id} className={cn("transition-colors", feedback.isRead && "bg-muted/50")}>
              <CardHeader className='pb-4'>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-lg">{feedback.studentName}</CardTitle>
                        <CardDescription className="text-sm">
                            {feedback.studentEmail} - {formatDistanceToNow(new Date(feedback.timestamp), { addSuffix: true })}
                        </CardDescription>
                    </div>
                     <div className="flex items-center space-x-2">
                        <Switch
                            id={`read-switch-${feedback.id}`}
                            checked={feedback.isRead}
                            onCheckedChange={(checked) => handleReadToggle(feedback.id, checked)}
                        />
                        <Label htmlFor={`read-switch-${feedback.id}`}>{feedback.isRead ? "Read" : "Unread"}</Label>
                    </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-card-foreground">{feedback.message}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 text-muted-foreground border rounded-lg">
          <p className="text-lg">No feedback messages yet.</p>
        </div>
      )}
    </div>
  );
}
