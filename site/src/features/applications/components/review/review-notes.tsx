"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MessageSquarePlus } from "lucide-react";
import { useForm } from "react-hook-form";

import { fieldAria, FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime } from "@/lib/format";

import { useAddReviewNote } from "../../hooks/use-application-mutations";
import { noteSchema, type ApplicationDetail, type NoteValues } from "../../schemas/application-schemas";

export function ReviewNotes({ application }: { application: ApplicationDetail }) {
  const addNote = useAddReviewNote(application.id);
  const form = useForm<NoteValues>({ resolver: zodResolver(noteSchema), defaultValues: { body: "" } });
  const bodyError = form.formState.errors.body?.message;

  const submit = form.handleSubmit(({ body }) => addNote.mutate(body, { onSuccess: () => form.reset() }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Review notes</CardTitle>
        <CardDescription>Internal notes for administrators. Drivers don&apos;t see these.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <form onSubmit={submit} noValidate className="grid gap-2">
          <FormField id="review-note" label="Add a note" error={bodyError} hideLabel>
            <Textarea
              {...fieldAria("review-note", bodyError)}
              rows={3}
              placeholder="Add a note for other reviewers…"
              {...form.register("body")}
            />
          </FormField>
          <Button type="submit" variant="outline" size="sm" className="justify-self-end" disabled={addNote.isPending}>
            {addNote.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <MessageSquarePlus aria-hidden />}
            Add note
          </Button>
        </form>
        {application.notes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No notes yet.</p>
        ) : (
          <ul className="grid gap-3">
            {application.notes.map((note) => (
              <li key={note.id} className="rounded-xl bg-muted px-3 py-2.5 text-sm">
                <p className="whitespace-pre-line">{note.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {note.authorName} · {formatDateTime(note.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
