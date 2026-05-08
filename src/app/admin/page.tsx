'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Bus, Route, Users, MessageSquare } from "lucide-react";
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { useAdminStore } from "@/lib/store";

export default function AdminDashboardPage() {
  const { routes, drivers, students, feedbacks } = useAdminStore();

  const unreadFeedbackCount = feedbacks.filter(f => !f.isRead).length;
  const sortedFeedbacks = [...feedbacks].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold font-headline">Admin Dashboard</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Routes</CardTitle>
            <Route className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{routes.length}</div>
            <p className="text-xs text-muted-foreground">Managed routes</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Drivers</CardTitle>
            <Bus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{drivers.length}</div>
            <p className="text-xs text-muted-foreground">Active drivers</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Registered Students
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{students.length}</div>
            <p className="text-xs text-muted-foreground">Students using the service</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unread Feedback</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{unreadFeedbackCount}</div>
            <p className="text-xs text-muted-foreground">
              {feedbacks.length - unreadFeedbackCount} already read
            </p>
          </CardContent>
        </Card>
      </div>
      <div className="mt-8">
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Recent Feedback</CardTitle>
                  <CardDescription>The latest three messages from students.</CardDescription>
                </div>
                <Button asChild variant="outline">
                    <Link href="/admin/feedback">View All</Link>
                </Button>
            </CardHeader>
            <CardContent>
              {sortedFeedbacks.length > 0 ? (
                <div className="space-y-4">
                    {sortedFeedbacks.slice(0, 3).map((feedback) => (
                        <div key={feedback.id} className="p-3 rounded-lg border bg-background hover:bg-muted/50">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-semibold">{feedback.studentName} <span className="text-sm font-normal text-muted-foreground">({feedback.studentEmail})</span></p>
                                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{feedback.message}</p>
                                </div>
                                <span className="text-xs text-muted-foreground whitespace-nowrap">
                                  {formatDistanceToNow(new Date(feedback.timestamp), { addSuffix: true })}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <p>No feedback messages yet.</p>
                </div>
              )}
            </CardContent>
        </Card>
      </div>
    </div>
  );
}