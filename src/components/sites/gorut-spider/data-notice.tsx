export function DataNotice({ message }: { message: string }) {
  return (
    <div className="container-page py-16">
      <section role="status" className="max-w-2xl border-l-4 border-primary bg-muted p-6">
        <h1 className="text-xl">SPIDER GORUT</h1>
        <p className="mt-2 text-muted-foreground">{message}</p>
      </section>
    </div>
  );
}
