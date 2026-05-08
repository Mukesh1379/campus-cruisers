'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useAdminStore } from '@/lib/store';
import { Student } from '@/lib/data';
import { useState, useMemo, useEffect } from 'react';
import { Loader2, Check, ChevronsUpDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const formSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  studentId: z.string().min(1, { message: 'Roll Number is required.' }),
  department: z.string().min(1, { message: 'Department is required.' }),
  stopId: z.string().optional(),
});

type StudentFormProps = {
  children: React.ReactNode;
  student?: Student;
};

export function StudentForm({ children, student }: StudentFormProps) {
  const { routes, addStudent, updateStudent } = useAdminStore();
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: student?.name || '',
      studentId: student?.studentId || '',
      department: student?.department || '',
      stopId: student?.stopId || 'none',
    },
  });

  const allStops = useMemo(() => {
    return routes.flatMap(r => (r.stops || []).map(s => ({ 
      ...s, 
      routeName: r.name,
      busRouteId: r.id 
    })));
  }, [routes]);

  const filteredStops = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return allStops;
    return allStops.filter(s => 
      String(s.name || '').toLowerCase().includes(q) || 
      String(s.routeName || '').toLowerCase().includes(q)
    );
  }, [allStops, searchTerm]);

  useEffect(() => {
    if (isOpen && student?.stopId) {
      const stop = allStops.find(s => s.id === student.stopId);
      if (stop) setSearchTerm(stop.name);
    }
  }, [isOpen, student, allStops]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    try {
      const rollNumber = values.studentId.trim().toUpperCase();
      const derivedEmail = `${rollNumber.toLowerCase()}@student.cruiser.com`;

      const studentData = {
        name: values.name,
        studentId: rollNumber,
        department: values.department,
        email: derivedEmail,
        stopId: values.stopId === 'none' ? '' : values.stopId!,
        password: 'spcet@1127', 
      };

      if (student) {
        await updateStudent({ ...studentData, id: student.id });
        toast({ title: 'Student Updated', description: `${values.name} updated successfully.` });
      } else {
        await addStudent(studentData as any);
        toast({ title: 'Student Registered', description: `${values.name} is now in the system.` });
      }
      setIsOpen(false);
      form.reset();
      setSearchTerm("");
    } catch (error: any) {
       toast({ variant: "destructive", title: 'Error', description: error.message || 'Could not save student.' });
    } finally {
        setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      setIsOpen(open);
      if (!open) {
        setSearchTerm("");
        form.reset();
      }
    }}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{student ? 'Edit Student' : 'Register Student'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Alice Johnson" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="studentId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Roll Number</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. U2024001" {...field} readOnly={!!student} className="uppercase" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="department"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Department</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. CSE, ECE, IT" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="stopId"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Assigned Stop</FormLabel>
                  <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <div className="relative">
                          <Input
                            placeholder="Type to find a stop..."
                            autoComplete="off"
                            value={searchTerm}
                            onChange={(e) => {
                              setSearchTerm(e.target.value);
                              if (!isPopoverOpen) setIsPopoverOpen(true);
                              if (!e.target.value) field.onChange("none");
                            }}
                            onFocus={() => setIsPopoverOpen(true)}
                            className="pr-10 cursor-text"
                          />
                          <ChevronsUpDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 opacity-50 pointer-events-none" />
                        </div>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent 
                      className="w-[var(--radix-popover-trigger-width)] p-0 overflow-hidden shadow-xl" 
                      align="start"
                    >
                      <div 
                        className="max-h-[300px] w-full overflow-y-auto custom-scrollbar bg-popover overscroll-contain"
                        onWheel={(e) => e.stopPropagation()}
                        style={{ scrollbarWidth: 'thin' }}
                      >
                        <div className="p-1">
                          <div
                            role="button"
                            className="w-full flex items-center px-2 py-2 text-sm hover:bg-accent rounded-sm cursor-pointer transition-colors"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              field.onChange("none");
                              setSearchTerm("");
                              setIsPopoverOpen(false);
                            }}
                          >
                            <div className={cn(
                              "mr-3 h-4 w-4 shrink-0 border rounded flex items-center justify-center transition-colors",
                              (field.value === "none" || !field.value) ? "bg-primary border-primary" : "border-muted-foreground/30"
                            )}>
                              {(field.value === "none" || !field.value) && <Check className="h-3 w-3 text-primary-foreground stroke-[3]" />}
                            </div>
                            <span className="font-medium">Unassigned</span>
                          </div>
                          
                          {routes.map((route) => {
                            const routeStops = filteredStops.filter(s => s.busRouteId === route.id);
                            if (routeStops.length === 0) return null;
                            return (
                              <div key={route.id} className="mt-1">
                                <div className="px-2 py-1 text-[10px] font-bold text-muted-foreground uppercase tracking-wider bg-muted/30 sticky top-0 z-10">
                                  {route.name}
                                </div>
                                {routeStops.map((stop) => (
                                  <div
                                    key={stop.id}
                                    role="button"
                                    className="w-full flex items-center px-2 py-2 text-sm hover:bg-accent rounded-sm cursor-pointer transition-colors group"
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      field.onChange(stop.id);
                                      setSearchTerm(stop.name);
                                      setIsPopoverOpen(false);
                                    }}
                                  >
                                    <div className={cn(
                                      "mr-3 h-4 w-4 shrink-0 border rounded flex items-center justify-center transition-colors",
                                      field.value === stop.id ? "bg-primary border-primary" : "border-muted-foreground/30"
                                    )}>
                                      {field.value === stop.id && <Check className="h-3 w-3 text-primary-foreground stroke-[3]" />}
                                    </div>
                                    <div className="flex flex-col items-start overflow-hidden text-left">
                                       <span className="truncate w-full font-medium">{stop.name}</span>
                                       {stop.stopTime && (
                                         <span className="text-[10px] text-primary font-bold">{stop.stopTime}</span>
                                       )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            );
                          })}
                          {filteredStops.length === 0 && (
                            <div className="p-4 text-center text-sm text-muted-foreground">
                              No matching stops found.
                            </div>
                          )}
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="secondary">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {student ? 'Save Changes' : 'Register Student'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}