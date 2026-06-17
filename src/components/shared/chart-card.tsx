import { Card } from "@/components/ui/card";
export function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-4">
      <h3 className="text-sm font-semibold mb-4">{title}</h3>
      <div className="h-64">{children}</div>
    </Card>
  );
}
