import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { projects } from "@/lib/db/schema";
import { getSessionUser } from "@/lib/session";
import { getBoardData } from "@/features/projects/server/board";
import { ProjectWorkspace } from "@/features/projects/components/project-workspace";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ projectId: string }>;
}): Promise<Metadata> {
  const { projectId } = await params;
  if (!uuidPattern.test(projectId)) return { title: "Station" };
  const project = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
    columns: { name: true },
  });
  return { title: project ? `${project.name} · Station` : "Station" };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");
  if (!uuidPattern.test(projectId)) notFound();

  const project = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
  });
  if (!project) notFound();

  const isOwner = project.ownerId === user.id;
  if (!isOwner && user.role !== "admin") notFound();

  const board = await getBoardData(project, user, isOwner);

  return <ProjectWorkspace initialData={board} />;
}
