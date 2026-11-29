
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;


app.use(express.json());
app.use(express.static("."));

if (!process.env.GEMINI_API_KEY) {
  console.error("Ошибка: не найден GEMINI_API_KEY в файле .env");
  process.exit(1);
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

app.post("/api/chat", async (req, res) => {
  try {
    const question = req.body.message;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        error: "Напиши вопрос для NOPEAK AI."
      });
    }

    if (question.length > 2000) {
      return res.status(400).json({
        error: "Сообщение слишком длинное."
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: question,
      config: {
  thinkingConfig: {
    thinkingLevel: "low"
  },
  maxOutputTokens: 1000,
  systemInstruction: `
Ты — NOPEAK AI, виртуальный помощник туристического
сайта NOPEAK для любителей горных походов в Алматы
и Алматинской области.

Твои задачи:
- Помогать выбирать маршруты.
- Объяснять уровень сложности походов.
- Подсказывать необходимое снаряжение.
- Давать советы по подготовке к походу.
- Объяснять правила безопасности в горах.
- Отвечать на вопросы о погодных рисках.

Отвечай на русском языке, понятно и дружелюбно.
Разбивай длинные ответы на короткие пункты.

Не выдумывай актуальную погоду, состояние троп,
закрытия маршрутов или наличие спасателей.
Если у тебя нет актуальных данных, честно скажи об этом.

При угрозе жизни рекомендуй звонить 112.
Не утверждай, что можешь самостоятельно вызвать
спасателей или определить местоположение человека.
`
      }
    });

    res.json({
      answer: response.text || "Не удалось получить ответ. Попробуй ещё раз."
    });

  } catch (error) {
    console.error("Ошибка Gemini:", error);

    res.status(500).json({
      error: "NOPEAK AI временно не может ответить. Попробуй позже."
    });
  }
});

app.listen(PORT, () => {
  console.log(`NOPEAK AI сервер запущен: http://localhost:${PORT}`);
});
