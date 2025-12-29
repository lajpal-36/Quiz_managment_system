'use client';

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardTitle, CardHeader, CardDescription, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { motion, AnimatePresence } from "framer-motion"
import { CheckCircle2, FileDown, AlertCircle, Send } from "lucide-react"

// Base URL for API - adjust according to your setup
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function QuizPage() {
    const params = useParams()
    const token = params?.token as string

    const [quiz, setQuiz] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    // Student Info
    const [studentInfo, setStudentInfo] = useState({ name: "", email: "", subject: "" })
    const [started, setStarted] = useState(false)

    // MCQ State
    const [answers, setAnswers] = useState<Record<string, number>>({})

    // Result
    const [result, setResult] = useState<any>(null)
    const [submissionLoading, setSubmissionLoading] = useState(false)

    // File Quiz State
    const [fileTextAnswer, setFileTextAnswer] = useState("")
    const [selectedFile, setSelectedFile] = useState<File | null>(null)

    useEffect(() => {
        if (!token) return
        
        const fetchQuiz = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/quizzes/quiz/${token}`)
                if (!response.ok) {
                    throw new Error("Quiz not found")
                }
                const data = await response.json()
                setQuiz(data)
            } catch (err: any) {
                setError(err.message || "Failed to load quiz")
            } finally {
                setLoading(false)
            }
        }
        
        fetchQuiz()
    }, [token])

    const handleStart = () => {
        if (!studentInfo.name || !studentInfo.email) return alert("Please fill your details")
        setStarted(true)
    }

    const handleOptionSelect = (questionId: number, optionIndex: number) => {
        setAnswers(prev => ({ ...prev, [questionId]: optionIndex + 1 }))
    }

    const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setSelectedFile(e.target.files[0])
        }
    }

    const handleSubmit = async () => {
        if (!confirm("Submit quiz?")) return
        setSubmissionLoading(true)

        try {
            if (quiz.quiz_type === "MCQ") {
                // MCQ Submission using JSON
                const endpoint = `${API_BASE_URL}/submissions/mcq/${token}`
                const submissionData = {
                    student_name: studentInfo.name,
                    student_email: studentInfo.email,
                    subject: studentInfo.subject,
                    answers: answers
                }
                
                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(submissionData)
                })
                
                if (!response.ok) {
                    const errorData = await response.json()
                    throw new Error(errorData.message || "Submission failed")
                }
                
                const data = await response.json()
                setResult(data)
            } else {
                // FILE Quiz Submission using FormData
                const endpoint = `${API_BASE_URL}/students/submit/${token}`
                
                // Create FormData
                const formData = new FormData()
                formData.append('name', studentInfo.name)
                formData.append('email', studentInfo.email)
                formData.append('subject', studentInfo.subject || '')
                formData.append('text_answer', fileTextAnswer || '')
                
                // Append file if exists
                if (selectedFile) {
                    console.log('Appending file:', selectedFile.name, selectedFile.type, selectedFile.size)
                    formData.append('file', selectedFile)
                } else {
                    console.log('No file selected')
                }
                
                // Log FormData contents (for debugging)
                console.log('FormData entries:')
                for (let pair of formData.entries()) {
                    console.log(pair[0] + ': ', pair[1])
                }
                
                // Send request with FormData
                // NOTE: DO NOT set Content-Type header for FormData - browser will set it automatically with boundary
                const response = await fetch(endpoint, {
                    method: 'POST',
                    body: formData,
                    // No headers for FormData - browser sets them automatically
                })
                
                if (!response.ok) {
                    const errorData = await response.json()
                    throw new Error(errorData.message || errorData.errors || "Submission failed")
                }
                
                const data = await response.json()
                setResult(data)
            }
        } catch (err: any) {
            console.error('Submission error:', err)
            alert(err.message || "Submission failed")
        } finally {
            setSubmissionLoading(false)
        }
    }

    if (loading) return <div className="flex h-screen items-center justify-center">Loading quiz...</div>
    if (error) return <div className="flex h-screen items-center justify-center text-destructive">{error}</div>

    if (result) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4 bg-background">
                <Card className="max-w-md w-full text-center py-10">
                    <CardContent className="flex flex-col items-center gap-6">
                        <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                            <CheckCircle2 className="w-10 h-10 text-green-600 dark:text-green-400" />
                        </div>
                        <div>
                            <h2 className="text-3xl font-bold mb-2">Quiz Submitted!</h2>
                            {result.score !== undefined && (
                                <p className="text-2xl font-medium mt-4">
                                    Your Score: <span className="text-primary">{result.score}</span> / {result.total}
                                </p>
                            )}
                            <p className="text-muted-foreground mt-2">{result.message}</p>
                        </div>
                    </CardContent>
                </Card>
            </div>
        )
    }

    // Registration "Gate"
    if (!started) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4 bg-muted/30">
                <Card className="max-w-md w-full">
                    <CardHeader>
                        <CardTitle>{quiz.title}</CardTitle>
                        <CardDescription>Enter your details to start the quiz.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Full Name</label>
                            <Input value={studentInfo.name} onChange={e => setStudentInfo({ ...studentInfo, name: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Email Address</label>
                            <Input type="email" value={studentInfo.email} onChange={e => setStudentInfo({ ...studentInfo, email: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Subject (Optional)</label>
                            <Input value={studentInfo.subject} onChange={e => setStudentInfo({ ...studentInfo, subject: e.target.value })} />
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button className="w-full" onClick={handleStart}>Start Quiz</Button>
                    </CardFooter>
                </Card>
            </div>
        )
    }

    // Actual Quiz Interface
    return (
        <div className="min-h-screen bg-muted/30 py-10 px-4">
            <div className="max-w-3xl mx-auto space-y-8">
                <div className="flex justify-between items-center bg-card p-6 rounded-xl border">
                    <h1 className="text-2xl font-bold truncate pr-4">{quiz.title}</h1>
                    <div className="text-sm text-muted-foreground bg-secondary px-3 py-1 rounded-full">
                        {quiz.quiz_type}
                    </div>
                </div>

                {quiz.quiz_type === 'FILE' && (
                    <Card>
                        <CardContent className="flex flex-col items-center py-6 gap-6">
                            <div className="flex flex-col items-center text-center gap-2">
                                <FileText className="w-16 h-16 text-primary/50" />
                                <h3 className="text-lg font-medium">Step 1: Download Questions</h3>
                                <p className="text-muted-foreground text-sm max-w-sm">
                                    Download the question file to view the quiz content.
                                </p>
                                <a href={`http://localhost:5000/${quiz.file_path}`} target="_blank" download>
                                    <Button variant="outline" className="gap-2 mt-2">
                                        <FileDown className="w-5 h-5" /> Download File
                                    </Button>
                                </a>
                            </div>

                            <div className="w-full border-t pt-6 space-y-4">
                                <div className="space-y-2">
                                    <h3 className="text-lg font-medium text-center">Step 2: Submit Your Answers</h3>
                                    <p className="text-muted-foreground text-sm text-center pb-2">
                                        Write your answers below OR upload an answer file.
                                    </p>

                                    <label className="text-sm font-medium">Text Answer / Remarks</label>
                                    <Textarea
                                        placeholder="Type your answers here..."
                                        className="min-h-[150px]"
                                        value={fileTextAnswer}
                                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFileTextAnswer(e.target.value)}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Upload Answer File (Optional)</label>
                                    <Input
                                        type="file"
                                        onChange={onFileChange}
                                        className="cursor-pointer"
                                    />
                                    {selectedFile && (
                                        <p className="text-xs text-muted-foreground">
                                            Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(2)} KB)
                                        </p>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                        <CardFooter className="justify-center border-t p-6 bg-muted/20">
                            <Button 
                                size="lg" 
                                onClick={handleSubmit} 
                                disabled={submissionLoading}
                            >
                                {submissionLoading ? "Submitting..." : "I have completed the quiz"}
                            </Button>
                        </CardFooter>
                    </Card>
                )}

                {quiz.quiz_type === 'MCQ' && (
                    <div className="space-y-6">
                        {quiz.questions.map((q: any, i: number) => (
                            <Card key={q.id}>
                                <CardHeader>
                                    <CardTitle className="text-lg font-medium">
                                        <span className="text-muted-foreground mr-2">{i + 1}.</span>
                                        {q.question}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    {q.options.map((opt: string, optIndex: number) => {
                                        const isSelected = answers[q.id] === (optIndex + 1)
                                        return (
                                            <div
                                                key={optIndex}
                                                onClick={() => handleOptionSelect(q.id, optIndex)}
                                                className={`
                                                flex items-center p-4 rounded-lg border cursor-pointer transition-all
                                                ${isSelected ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:border-primary/50 hover:bg-muted/50'}
                                            `}
                                            >
                                                <div className={`
                                                w-5 h-5 rounded-full border mr-4 flex items-center justify-center
                                                ${isSelected ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground'}
                                            `}>
                                                    {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                                                </div>
                                                <span>{opt}</span>
                                            </div>
                                        )
                                    })}
                                </CardContent>
                            </Card>
                        ))}

                        <div className="flex justify-end pt-6 pb-20">
                            <Button size="lg" className="w-full md:w-auto px-12 text-lg" onClick={handleSubmit} disabled={submissionLoading}>
                                Submit Quiz <Send className="w-5 h-5 ml-2" />
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

function FileText(props: any) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" x2="8" y1="13" y2="13" />
            <line x1="16" x2="8" y1="17" y2="17" />
            <line x1="10" x2="8" y1="9" y2="9" />
        </svg>
    )
}