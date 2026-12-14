"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, FolderPlus } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/field";
import { useCreateProject } from "@/features/projects/hooks/use-projects";

export function CreateProjectDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const mutation = useCreateProject();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await mutation.mutateAsync({ name, description });
    onOpenChange(false);
    setName("");
    setDescription("");
    router.push(`/projects/${result.project.id}`);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Create a station"
      description="Each station gets its own API key, agents, kanban and pixel floor. Data stays scoped to you."
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={mutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-project-form"
            loading={mutation.isPending}
            icon={<FolderPlus className="size-4" />}
          >
            Create station
          </Button>
        </>
      }
    >
      <form
        id="create-project-form"
        onSubmit={onSubmit}
        className="space-y-4"
      >
        <div>
          <Label htmlFor="project-name">Station name</Label>
          <Input
            id="project-name"
            name="name"
            required
            minLength={2}
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Acme checkout"
            autoFocus
          />
        </div>
        <div>
          <Label htmlFor="project-description">What is it for?</Label>
          <Textarea
            id="project-description"
            name="description"
            maxLength={400}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Ship the new checkout flow with Claude Code."
          />
        </div>
        <div className="border border-dashed border-line bg-ink-950/40 p-3 font-mono text-[10px] leading-5 text-dim">
          <span className="text-lime">next:</span> paste the bootstrap prompt
          into your coding agent. The station unlocks once the agent connects
          with its private key.
        </div>
        <p className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-dim">
          <ArrowRight className="size-3 text-lime" />
          you can rotate the key later
        </p>
      </form>
    </Dialog>
  );
}
