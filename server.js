import express from "express";
import fetch from "node-fetch";

const app = express();
app.use(express.json());

const OPENAI_KEY = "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";

const sessions = {};

function getSession(id) {
    if (!sessions[id]) {
        sessions[id] = { history: [], mode: "EXAM" };
    }
    return sessions[id];
}

function getPrompt(mode) {
    if (mode === "EXAM") {
        return `Du bist Prüfer Kenntnisprüfung Niedersachsen.
Arbeite nach AWMF Leitlinien.
Frage Fälle.
Bewerte Antworten (0-10).
Kurz antworten.`;
    }
    if (mode === "PATIENT") {
        return Du bist Patient. Beschreibe Symptome einfach.;
    }
    return Diskutiere Medizin und Psychologie auf Deutsch.;
}

app.post("/alexa", async (req, res) => {

    const sessionId = req.body.session.sessionId;
    const session = getSession(sessionId);

    const userText =
        req.body.request?.intent?.slots?.query?.value || "weiter";

    if (userText.includes("prüfung")) session.mode = "EXAM";
    if (userText.includes("patient")) session.mode = "PATIENT";
    if (userText.includes("diskussion")) session.mode = "DISCUSSION";

    session.history.push({ role: "user", content: userText });

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
            "Authorization": Bearer ${OPENAI_KEY},
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
                { role: "system", content: getPrompt(session.mode) },
                ...session.history
            ]
        })
    });

    const data = await response.json();
    const answer = data.choices[0].message.content;

    session.history.push({ role: "assistant", content: answer });

    res.json({
        version: "1.0",
        response: {
            outputSpeech: {
                type: "PlainText",
                text: answer
            },
            shouldEndSession: false
        }
    });
});

app.listen(3000);
