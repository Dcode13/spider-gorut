export const tones = {
  success: { text: "text-success", fill: "bg-fill-success", surface: "bg-fill-success/12" },
  warning: { text: "text-warning", fill: "bg-fill-warning", surface: "bg-fill-warning/18" },
  destructive: { text: "text-destructive", fill: "bg-fill-destructive", surface: "bg-fill-destructive/10" },
};

export type Tone = keyof typeof tones;

export const statuses: { status: string; tone: Tone; range: string }[] = [
  { status: "Sangat Inovatif", tone: "success", range: "Nilai 75% ke atas" },
  { status: "Inovatif", tone: "warning", range: "Nilai 50% sampai di bawah 75%" },
  { status: "Kurang Inovatif", tone: "destructive", range: "Nilai di bawah 50%" },
];
