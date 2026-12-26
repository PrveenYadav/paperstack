import { Workspace } from "@/components/Workspace";

export default async function DocumentPage(
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return <Workspace documentId={id} />;
}
