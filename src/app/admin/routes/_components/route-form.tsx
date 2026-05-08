'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFieldArray } from 'react-hook-form';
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
import { useAdminStore } from '@/lib/store';
import { Route } from '@/lib/data';
import { useState } from 'react';
import { Loader2, PlusCircle, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const stopSchema = z.object({
  name: z.string().min(1, 'Stop name is required'),
  stopTime: z.string().optional(),
  latitude: z.coerce.number().min(-90, "Invalid latitude").max(90, "Invalid latitude"),
  longitude: z.coerce.number().min(-180, "Invalid longitude").max(180, "Invalid longitude"),
});

const formSchema = z.object({
  name: z.string().min(2, { message: 'Route name must be at least 2 characters.' }),
  stops: z.array(stopSchema).min(1, 'At least one stop is required'),
});

type RouteFormProps = {
  children: React.ReactNode;
  route?: Route;
};

export function RouteForm({ children, route }: RouteFormProps) {
  const { addRoute, updateRoute } = useAdminStore();
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: route
      ? { 
          name: route.name, 
          stops: route.stops.map(s => ({ 
            name: s.name, 
            stopTime: s.stopTime || '', 
            latitude: s.latitude, 
            longitude: s.longitude 
          })) 
        }
      : {
          name: '',
          stops: [{ name: '', stopTime: '', latitude: 0, longitude: 0 }],
        },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'stops',
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    try {
        const routeData = {
            ...values,
            stops: values.stops.map((stop, index) => ({
                id: route ? route.stops[index]?.id || `s-${Date.now()}-${index}`: `s-${Date.now()}-${index}`,
                ...stop,
                order: index + 1,
            }))
        }
      if (route) {
        await updateRoute({ ...route, ...routeData });
        toast({ title: 'Route Updated', description: `${values.name} has been updated.`});
      } else {
        await addRoute({ ...routeData });
        toast({ title: 'Route Added', description: `${values.name} has been added.`});
      }
      setIsOpen(false);
      form.reset();
    } catch (error) {
       toast({ variant: "destructive", title: 'Something went wrong', description: 'Could not save route.' });
    } finally {
        setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{route ? 'Edit Route' : 'Add New Route'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Route Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., North Campus Express" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div>
              <FormLabel>Stops</FormLabel>
              <div className="space-y-3 mt-2 max-h-64 overflow-y-auto pr-2">
                {fields.map((field, index) => (
                  <div key={field.id} className="p-3 border rounded-lg space-y-3 relative">
                     <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-muted-foreground shrink-0">{index + 1}</span>
                        <FormField
                            control={form.control}
                            name={`stops.${index}.name`}
                            render={({ field }) => (
                                <FormItem className="flex-1">
                                <FormLabel className="sr-only">Stop Name</FormLabel>
                                <FormControl>
                                    <Input placeholder={`Stop ${index + 1} Name`} {...field} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name={`stops.${index}.stopTime`}
                            render={({ field }) => (
                                <FormItem className="w-24">
                                <FormLabel className="sr-only">Time</FormLabel>
                                <FormControl>
                                    <Input placeholder="08:30 AM" {...field} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                         <Button type="button" variant="destructive" size="icon" onClick={() => remove(index)} disabled={fields.length <= 1}>
                            <Trash2 className="h-4 w-4" />
                         </Button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                         <FormField
                            control={form.control}
                            name={`stops.${index}.latitude`}
                            render={({ field }) => (
                                <FormItem>
                                <FormControl>
                                    <Input type="number" step="any" placeholder="Latitude" {...field} />
                                </FormControl>
                                </FormItem>
                            )}
                            />
                        <FormField
                            control={form.control}
                            name={`stops.${index}.longitude`}
                            render={({ field }) => (
                                <FormItem>
                                <FormControl>
                                    <Input type="number" step="any" placeholder="Longitude" {...field} />
                                </FormControl>
                                </FormItem>
                            )}
                        />
                      </div>
                  </div>
                ))}
              </div>
               <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => append({ name: '', stopTime: '', latitude: 0, longitude: 0 })}
                >
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Stop
                </Button>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="secondary">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {route ? 'Save Changes' : 'Create Route'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}