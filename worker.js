
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Gemini chat endpoint
    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return Response.json(
          { error: "Method not allowed" },
          { status: 405 }
        );
      }

      if (!env.GEMINI_API_KEY) {
        return Response.json(
          { error: "Gemini API key is not configured." },
          { status: 500 }
        );
      }

      try {
        const body = await request.json();
        const message = body.message;

        if (
          typeof message !== "string" ||
          !message.trim() ||
          message.length > 10000
        ) {
          return Response.json(
            { error: "Please enter a valid message." },
            { status: 400 }
          );
        }

        const geminiResponse = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": env.GEMINI_API_KEY
            },
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [{ text: message.trim() }]
                }
              ]
            })
          }
        );

        const data = await geminiResponse.json();

        if (!geminiResponse.ok) {
          return Response.json(
            {
              error: data.error?.message || "Gemini request failed."
            },
            { status: geminiResponse.status }
          );
        }

        const reply =
          data.candidates?.[0]?.content?.parts
            ?.map(part => part.text || "")
            .join("")
            .trim();

        if (!reply) {
          return Response.json(
            { error: "Gemini returned an empty response." },
            { status: 502 }
          );
        }

        return Response.json({ reply });

      } catch (error) {
        return Response.json(
          { error: "Unable to process your request." },
          { status: 500 }
        );
      }
    }

    // Serve the website files
    return env.ASSETS.fetch(request);
  }
};
