"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/field";
import type { NewTaskInput } from "@/features/tasks/hooks/use-task-mutations";
import type { TaskPriority } from "@/features/tasks/types";

const priorities: TaskPriority[] = ["low", "medium", "high", "urgent"];

export function NewTaskDialog({
  open,
  onOpenChange,
  onSubmit,
  submitting,
  defaultStatus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: NewTaskInput) => Promise<void> | void;
  submitting: boolean;
  defaultStatus?: "backlog" | "in_progress";
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [steps, setSteps] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const stepList = steps
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 30);
    await onSubmit({
      title,
      description,
      priority,
      steps: stepList,
      status: defaultStatus,
    });
    setTitle("");
    setDescription("");
    setSteps("");
    setPriority("medium");
    onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="New task"
      description="Drop a task onto the board. Your agent can pick it up, or you can move it yourself."
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="new-task-form"
            loading={submitting}
            icon={<Plus className="size-4" />}
          >
            Add task
          </Button>
        </>
      }
    >
      <form id="new-task-form" onSubmit={submit} className="space-y-4">
        <div>
          <Label htmlFor="task-title">Title</Label>
          <Input
            id="task-title"
            required
            minLength={2}
            maxLength={200}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Add checkout retry handling"
            autoFocus
          />
        </div>
        <div>
          <Label htmlFor="task-description">Description</Label>
          <Textarea
            id="task-description"
            maxLength={8000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="What should be true when this is done?"
          />
        </div>
        <div>
          <Label>Priority</Label>
          <div className="flex flex-wrap gap-1.5">
            {priorities.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setPriority(value)}
                className={
                  priority === value
                    ? "border border-lime/60 bg-lime/10 px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-lime"
                    : "border border-line bg-surface-2 px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-muted transition hover:text-fog"
                }
              >
                {value}
              </button>
            ))}
          </div>
        </div>
        <div>
          <Label htmlFor="task-steps">Steps (one per line)</Label>
          <Textarea
            id="task-steps"
            value={steps}
            onChange={(event) => setSteps(event.target.value)}
            placeholder={"Inspect the current flow\nAdd retry wrapper\nCover with a test"}
            className="min-h-20 font-mono text-xs"
          />
          <p className="mt-1 font-mono text-[9px] text-dim">
            Optional. Agents can check these off as they work.
          </p>
        </div>
      </form>
    </Dialog>
  );
}
