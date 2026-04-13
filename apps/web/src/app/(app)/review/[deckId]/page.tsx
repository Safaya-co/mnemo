type Props = {
  params: Promise<{ deckId: string }>;
};

export default async function ReviewPage({ params }: Props) {
  const { deckId } = await params;

  return (
    <main className="flex min-h-screen items-center justify-center">
      <p className="text-gray-500 text-sm">
        Session de révision deck {deckId} — à implémenter (US-020 à US-026)
      </p>
    </main>
  );
}
