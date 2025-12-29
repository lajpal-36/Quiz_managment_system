'use client';

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { FileText, ListChecks, ArrowLeft, ArrowRight, Upload, Plus, Trash2, CheckCircle2 } from "lucide-react"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function CreateQuizPage() {
    const router = useRouter()
    const [step, setStep] = useState(1)
    const [loading, setLoading] = useState(false)

    // Step 1 Data
    const [title, setTitle] = useState("")
    const [type, setType] = useState<"MCQ" | "FILE">("MCQ")

    // Step 2 Data (MCQ)
    const [questions, setQuestions] = useState([
        { question: "", options: ["", "", "", ""], correct_option: 1 }
    ])

    // Step 2 Data (File)
    const [file, setFile] = useState<File | null>(null)

    // Result
    const [createdQuiz, setCreatedQuiz] = useState<{ id: number, token: string } | null>(null)

    // Helper function for API calls
    const apiFetch = async (url: string, options: RequestInit = {}) => {
        const token = localStorage.getItem('token');
        const headers = {
            ...options.headers,
            'Authorization': `Bearer ${token}`,
        };

        // Remove Content-Type for FormData (let browser set it)
        // if (options.body instanceof FormData) {
        //     delete headers['Content-Type'];
        // }

        const response = await fetch(`${API_BASE_URL}${url}`, {
            ...options,
            headers,
        });

        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || 'Request failed');
        }
        
        return data;
    }

    const handleStep1Submit = async () => {
        if (!title) return alert("Please enter a title")
        if (title.length < 3) return alert("Title must be at least 3 characters long")
        setLoading(true)
        try {
            // Create quiz wrapper first
            const data = await apiFetch('/quizzes/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    title,
                    quiz_type: type
                })
            })
            setCreatedQuiz({ id: data.quiz_id, token: data.quiz_token })
            setStep(2)
        } catch (err: any) {
            alert(err.message || "Failed to create quiz")
        } finally {
            setLoading(false)
        }
    }

    const handleAddQuestion = () => {
        setQuestions([...questions, { question: "", options: ["", "", "", ""], correct_option: 1 }])
    }

    const handleRemoveQuestion = (index: number) => {
        setQuestions(questions.filter((_, i) => i !== index))
    }

    const handleQuestionChange = (index: number, field: string, value: any) => {
        const newQuestions = [...questions]
        // @ts-ignore
        newQuestions[index][field] = value
        setQuestions(newQuestions)
    }

    const handleOptionChange = (qIndex: number, oIndex: number, value: string) => {
        const newQuestions = [...questions]
        newQuestions[qIndex].options[oIndex] = value
        setQuestions(newQuestions)
    }

    const handleFinishMCQ = async () => {
        if (!createdQuiz) return
        setLoading(true)
        try {
            // Send questions one by one
            for (const q of questions) {
                await apiFetch(`/quizzes/${createdQuiz.id}/questions`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        question: q.question,
                        options: q.options,
                        correct_option: Number(q.correct_option)
                    })
                })
            }
            setStep(3)
        } catch (err: any) {
            alert(err.message || "Failed to save questions")
        } finally {
            setLoading(false)
        }
    }

    const handleFinishFile = async () => {
        if (!createdQuiz || !file) return
        setLoading(true)
        
        // Create FormData
        const formData = new FormData()
        formData.append('file', file)
        
        console.log('Uploading file:', {
            name: file.name,
            size: file.size,
            type: file.type,
            quizId: createdQuiz.id
        });

        try {
            // Upload file using fetch
            const response = await fetch(`${API_BASE_URL}/quizzes/${createdQuiz.id}/upload`, {
                method: 'POST',
                body: formData,
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    // Don't set Content-Type - let browser set it with boundary
                },
                credentials: 'include', // Include cookies if needed
            })
            
            console.log('Response status:', response.status);
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Upload failed with status ${response.status}`);
            }
            
            const result = await response.json();
            console.log('Upload successful:', result);
            setStep(3)
        } catch (err: any) {
            console.error('Upload error:', err);
            alert(`Failed to upload file: ${err.message || 'Unknown error'}`)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center gap-4 mb-8">
                <Button variant="ghost" size="sm" onClick={() => router.back()}>
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back
                </Button>
                <h1 className="text-2xl font-bold">Create New Quiz</h1>
            </div>

            {step === 1 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Quiz Details</CardTitle>
                        <CardDescription>Start by giving your quiz a title and selecting its type.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Quiz Title</label>
                            <Input
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g. Mathematics Final Exam"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4 pt-4">
                            <div
                                className={`border-2 rounded-xl p-6 cursor-pointer hover:border-primary transition-colors flex flex-col items-center text-center gap-3 ${type === 'MCQ' ? 'border-primary bg-primary/5' : 'border-border'}`}
                                onClick={() => setType('MCQ')}
                            >
                                <ListChecks className="w-10 h-10 text-primary" />
                                <div className="font-semibold">Multiple Choice</div>
                                <div className="text-xs text-muted-foreground">Create questions with predefined options and auto-grading.</div>
                            </div>

                            <div
                                className={`border-2 rounded-xl p-6 cursor-pointer hover:border-primary transition-colors flex flex-col items-center text-center gap-3 ${type === 'FILE' ? 'border-primary bg-primary/5' : 'border-border'}`}
                                onClick={() => setType('FILE')}
                            >
                                <FileText className="w-10 h-10 text-primary" />
                                <div className="font-semibold">File Upload</div>
                                <div className="text-xs text-muted-foreground">Upload a PDF or Word document for students to view.</div>
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter className="flex justify-end">
                        <Button onClick={handleStep1Submit} disabled={loading} size="lg">
                            Next Step <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                    </CardFooter>
                </Card>
            )}

            {step === 2 && type === 'MCQ' && (
                <div className="space-y-6">
                    {questions.map((q, qIndex) => (
                        <Card key={qIndex}>
                            <CardHeader className="flex flex-row items-start justify-between">
                                <CardTitle className="text-lg">Question {qIndex + 1}</CardTitle>
                                {questions.length > 1 && (
                                    <Button variant="ghost" size="sm" onClick={() => handleRemoveQuestion(qIndex)} className="text-destructive">
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                )}
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <Input
                                    placeholder="Enter question text..."
                                    value={q.question}
                                    onChange={(e) => handleQuestionChange(qIndex, 'question', e.target.value)}
                                />

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {q.options.map((opt, oIndex) => (
                                        <div key={oIndex} className="flex gap-2 items-center">
                                            <div className="w-6 text-sm font-medium text-muted-foreground">{oIndex + 1}.</div>
                                            <Input
                                                placeholder={`Option ${oIndex + 1}`}
                                                value={opt}
                                                onChange={(e) => handleOptionChange(qIndex, oIndex, e.target.value)}
                                            />
                                        </div>
                                    ))}
                                </div>

                                <div className="flex items-center gap-4 pt-2">
                                    <label className="text-sm font-medium">Correct Option:</label>
                                    <select
                                        className="flex h-10 w-24 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                        value={q.correct_option}
                                        onChange={(e) => handleQuestionChange(qIndex, 'correct_option', e.target.value)}
                                    >
                                        {[1, 2, 3, 4].map(num => (
                                            <option key={num} value={num}>Option {num}</option>
                                        ))}
                                    </select>
                                </div>
                            </CardContent>
                        </Card>
                    ))}

                    <div className="flex gap-4">
                        <Button variant="outline" onClick={handleAddQuestion} className="w-full">
                            <Plus className="w-4 h-4 mr-2" /> Add Question
                        </Button>
                        <Button onClick={handleFinishMCQ} disabled={loading} className="w-full" size="lg">
                            Finish & Save Quiz
                        </Button>
                    </div>
                </div>
            )}

            {step === 2 && type === 'FILE' && (
                <Card>
                    <CardHeader>
                        <CardTitle>Upload Quiz File</CardTitle>
                        <CardDescription>Upload the document containing your quiz questions.</CardDescription>
                    </CardHeader>
                    <CardContent className="py-12 flex flex-col items-center justify-center border-2 border-dashed rounded-xl m-6 bg-muted/20">
                        <Upload className="w-12 h-12 text-muted-foreground mb-4" />
                        <input
                            type="file"
                            onChange={(e) => {
                                const selectedFile = e.target.files?.[0] || null;
                                setFile(selectedFile);
                                if (selectedFile) {
                                    console.log('File selected:', selectedFile.name, selectedFile.size);
                                }
                            }}
                            className="block w-full text-sm text-slate-500
                  file:mr-4 file:py-2 file:px-4
                  file:rounded-full file:border-0
                  file:text-sm file:font-semibold
                  file:bg-primary file:text-primary-foreground
                  hover:file:bg-primary/90
                  max-w-xs mx-auto
                "
                        />
                        {file && (
                            <div className="mt-4 text-center">
                                <p className="text-sm font-medium">Selected: {file.name}</p>
                                <p className="text-xs text-muted-foreground">
                                    Size: {(file.size / 1024).toFixed(2)} KB
                                </p>
                            </div>
                        )}
                    </CardContent>
                    <CardFooter className="flex justify-end">
                        <Button onClick={handleFinishFile} disabled={!file || loading}>
                            {loading ? "Uploading..." : "Complete Creation"}
                        </Button>
                    </CardFooter>
                </Card>
            )}

            {step === 3 && createdQuiz && (
                <Card className="text-center py-12">
                    <CardContent className="flex flex-col items-center gap-6">
                        <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                            <CheckCircle2 className="w-10 h-10 text-green-600 dark:text-green-400" />
                        </div>
                        <div>
                            <h2 className="text-3xl font-bold mb-2">Quiz Created!</h2>
                            <p className="text-muted-foreground">Your quiz is ready to share.</p>
                        </div>

                        <div className="bg-muted p-6 rounded-xl flex flex-col items-center gap-2 max-w-sm w-full">
                            <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Quiz Token</span>
                            <span className="text-4xl font-mono font-bold tracking-widest select-all">{createdQuiz.token}</span>
                        </div>

                        <div className="flex gap-4">
                            <Button variant="outline" onClick={() => {
                                navigator.clipboard.writeText(`${window.location.origin}/quiz/${createdQuiz.token}`)
                                alert("Link copied!")
                            }}>
                                Copy Link
                            </Button>
                            <Button onClick={() => router.push('/dashboard')}>
                                Go to Dashboard
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}