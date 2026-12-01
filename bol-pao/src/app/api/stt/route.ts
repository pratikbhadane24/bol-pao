import { ok } from "@/lib/api-response";
import { handle, isServiceHiccup, parseAudioForm } from "@/server/http";
import { transcribe } from "@/server/sarvam/stt";
import { SttFields } from "@/server/schemas";

export const POST = handle(async (req: Request) => {
  const { fields, audio } = await parseAudioForm(req, SttFields);
  try {
    const { transcript } = await transcribe(audio, fields);
    return ok({ transcript, serviceIssue: false });
  } catch (err) {
    if (!isServiceHiccup(err)) throw err;
    return ok({ transcript: "", serviceIssue: true });
  }
});
