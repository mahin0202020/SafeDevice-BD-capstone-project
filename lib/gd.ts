export interface GDScreeningResult {
  valid: boolean;
  detectedImei: string | null;
  confidence: number;
  source: 'fastapi' | 'rule-based-fallback';
}

export async function screenOnlineGDPdf(file: File): Promise<GDScreeningResult> {
  const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

  try {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${aiServiceUrl}/screen-gd`, {
      method: 'POST',
      body: formData,
    });

    if (response.ok) {
      const data = await response.json();
      return {
        valid: Boolean(data.valid),
        detectedImei: data.detected_imei ?? null,
        confidence: Number(data.confidence ?? 0.5),
        source: 'fastapi',
      };
    }
  } catch {
    // Fallback to rule-based validation when FastAPI service is offline
  }

  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const isWithinSize = file.size > 0 && file.size <= 5 * 1024 * 1024;

  return {
    valid: isPdf && isWithinSize,
    detectedImei: null,
    confidence: isPdf && isWithinSize ? 0.6 : 0.0,
    source: 'rule-based-fallback',
  };
}
