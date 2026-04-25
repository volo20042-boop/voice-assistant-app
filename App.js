import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import Voice from '@react-native-voice/voice';
import * as Speech from 'expo-speak';

const OPENAI_API_KEY = 'YOUR_API_KEY_HERE';

export default function App() {
  const [isListening, setIsListening] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Voice.onSpeechResults = onSpeechResults;
    Voice.onSpeechError = onSpeechError;
    return () => {
      Voice.destroy().then(Voice.removeAllListeners);
    };
  }, []);

  const onSpeechResults = (e) => {
    const text = e.value[0];
    setQuestion(text);
    setIsListening(false);
    sendQuestionToAI(text);
  };

  const onSpeechError = (e) => {
    console.error(e);
    setIsListening(false);
    Alert.alert('Ошибка', 'Не удалось распознать голос');
  };

  const startListening = async () => {
    try {
      setQuestion('');
      setAnswer('');
      setIsListening(true);
      await Voice.start('ru-RU');
    } catch (error) {
      console.error(error);
      setIsListening(false);
    }
  };

  const sendQuestionToAI = async (text) => {
    if (!text) return;
    setLoading(true);
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            { role: 'system', content: 'Ты полезный голосовой ассистент. Отвечай кратко и по делу.' },
            { role: 'user', content: text },
          ],
          max_tokens: 200,
        }),
      });
      const data = await response.json();
      const aiAnswer = data.choices[0].message.content;
      setAnswer(aiAnswer);
      Speech.speak(aiAnswer, { language: 'ru' });
    } catch (error) {
      console.error(error);
      setAnswer('Ошибка при получении ответа. Проверьте интернет и API-ключ.');
    } finally {
      setLoading(false);
    }
  };

  const clearAll = () => {
    setQuestion('');
    setAnswer('');
    Speech.stop();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Голосовой помощник</Text>
      <TouchableOpacity style={[styles.micButton, isListening && styles.listening]} onPress={startListening} disabled={loading}>
        <Text style={styles.micText}>{isListening ? '🎤 Слушаю...' : '🎙️ Задать вопрос голосом'}</Text>
      </TouchableOpacity>
      <ScrollView style={styles.conversation}>
        {question !== '' && (
          <View style={styles.questionBox}>
            <Text style={styles.label}>Ваш вопрос:</Text>
            <Text style={styles.questionText}>{question}</Text>
          </View>
        )}
        {loading && <ActivityIndicator size="large" color="#2196F3" />}
        {answer !== '' && !loading && (
          <View style={styles.answerBox}>
            <Text style={styles.label}>Ответ:</Text>
            <Text style={styles.answerText}>{answer}</Text>
          </View>
        )}
      </ScrollView>
      {(question !== '' || answer !== '') && (
        <TouchableOpacity style={styles.clearButton} onPress={clearAll}>
          <Text style={styles.clearText}>Очистить</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', paddingTop: 60, paddingHorizontal: 20 },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 30, color: '#333' },
  micButton: { backgroundColor: '#4CAF50', padding: 18, borderRadius: 40, alignItems: 'center', marginBottom: 30 },
  listening: { backgroundColor: '#ff5722' },
  micText: { color: '#fff', fontSize: 18, fontWeight: '600' },
  conversation: { flex: 1 },
  questionBox: { backgroundColor: '#e3f2fd', padding: 15, borderRadius: 16, marginBottom: 20 },
  answerBox: { backgroundColor: '#e8f5e9', padding: 15, borderRadius: 16, marginBottom: 20 },
  label: { fontWeight: 'bold', fontSize: 16, marginBottom: 8, color: '#555' },
  questionText: { fontSize: 16, color: '#0d47a1' },
  answerText: { fontSize: 16, color: '#1b5e20' },
  clearButton: { backgroundColor: '#ccc', padding: 12, borderRadius: 30, alignItems: 'center', marginTop: 10, marginBottom: 20 },
  clearText: { fontSize: 16, fontWeight: '500' },
});
