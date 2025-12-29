'use client';

import { useEffect, useState } from "react"
import api from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { FileText, ListChecks, Trash2, ExternalLink, Copy } from "lucide-react"
import Link from "next/link"
import { motion } from "framer-motion"

interface Quiz {
    id: number
    title: string
    quiz_type: string
    quiz_token: string
    created_at?: string
}

export default function DashboardPage() {
    const [quizzes, setQuizzes] = useState<Quiz[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string>("")

    const fetchQuizzes = async () => {
        try {
            const res = await api.get('/quizzes/')
            setQuizzes(Array.isArray(res.data) ? res.data : (res.data?.quizzes ?? []))
        } catch (err: any) {
            setError(err?.response?.data?.message || 'Failed to load quizzes')
            if (process.env.NODE_ENV !== 'production') {
                // eslint-disable-next-line no-console
                console.error('Fetch quizzes error:', err?.response?.data || err)
            }
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchQuizzes()
    }, [])

    const deleteQuiz = async (id: number) => {
        if (!confirm("Are you sure you want to delete this quiz?")) return
        try {
            await api.delete(`/quizzes/${id}`)
            setQuizzes(quizzes.filter(q => q.id !== id))
        } catch (err: any) {
            const message =
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                (err?.message?.includes('Network Error') ? 'Cannot reach the server. Check API URL and connectivity.' : '') ||
                'Failed to delete quiz'
            alert(message)
            if (process.env.NODE_ENV !== 'production') {
                // eslint-disable-next-line no-console
                console.error('Delete quiz error:', err?.response?.data || err)
            }
        }
    }

    const deleteAllQuizzes = async () => {
        if (!confirm("Delete ALL quizzes? This cannot be undone.")) return
        try {
            // Backend route provided: DELETE /api/quizzes/delete_all
            await api.delete('/quizzes/delete-all')
            setQuizzes([])
        } catch (err: any) {
            const message =
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                (err?.message?.includes('Network Error') ? 'Cannot reach the server. Check API URL and connectivity.' : '') ||
                'Failed to delete all quizzes'
            alert(message)
            if (process.env.NODE_ENV !== 'production') {
                // eslint-disable-next-line no-console
                console.error('Delete all quizzes error:', err?.response?.data || err)
            }
        }
    }

    const copyLink = (token: string) => {
        // Current URL host + /quiz/token
        const link = `${window.location.origin}/quiz/${token}`
        navigator.clipboard.writeText(link)
        alert("Link copied to clipboard!")
    }

    if (loading) return <div className="flex justify-center p-8">Loading...</div>

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Your Quizzes</h1>
                    <p className="text-muted-foreground">Manage and share your quizzes</p>
                </div>
                {quizzes.length > 0 && (
                    <Button
                        variant="outline"
                        onClick={deleteAllQuizzes}
                        className="gap-2 text-destructive border-destructive hover:bg-destructive/10"
                    >
                        Delete All
                    </Button>
                )}
            </div>

            {error && (
                <div className="text-destructive bg-destructive/10 border border-destructive/30 p-3 rounded-md">
                    {error}
                </div>
            )}

            {quizzes.length === 0 ? (
                <Card className="border-dashed border-2 py-12 flex flex-col items-center justify-center text-center">
                    <div className="bg-primary/10 p-4 rounded-full mb-4">
                        <FileText className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold">No quizzes yet</h3>
                    <p className="text-muted-foreground mb-6 max-w-sm">
                        Create your first quiz to get started. You can choose between MCQ or File-based quizzes.
                    </p>
                    <Link href="/create-quiz">
                        <Button>Create Quiz</Button>
                    </Link>
                </Card>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {quizzes.map((quiz, i) => (
                        <motion.div
                            key={quiz.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                        >
                            <Card className="h-full flex flex-col justify-between hover:shadow-lg transition-shadow relative overflow-hidden group">
                                <Link href={`/quiz-details/${quiz.id}`} className="absolute inset-0 z-0" />
                                <CardHeader className="relative z-10 pointer-events-none">
                                    <div className="flex justify-between items-start">
                                        <div className="bg-primary/10 px-2 py-1 rounded-md flex items-center gap-2">
                                            {quiz.quiz_type === 'MCQ' ? (
                                                <ListChecks className="w-4 h-4 text-primary" />
                                            ) : (
                                                <FileText className="w-4 h-4 text-primary" />
                                            )}
                                            <span className="text-xs font-semibold text-primary">
                                                {quiz.quiz_type === 'MCQ' ? 'MCQ Quiz' : 'File Quiz'}
                                            </span>
                                        </div>
                                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive pointer-events-auto" onClick={(e) => { e.stopPropagation(); deleteQuiz(quiz.id); }}>
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                    <CardTitle className="mt-4 truncate group-hover:text-primary transition-colors" title={quiz.title}>{quiz.title}</CardTitle>
                                    <CardDescription>Token: <span className="font-mono text-foreground font-medium">{quiz.quiz_token}</span></CardDescription>
                                </CardHeader>
                                <CardFooter className="flex gap-2 relative z-10">
                                    <Button variant="outline" className="flex-1 gap-2" onClick={(e) => { e.stopPropagation(); copyLink(quiz.quiz_token); }}>
                                        <Copy className="w-4 h-4" /> Copy Link
                                    </Button>
                                    <Link href={`/quiz/${quiz.quiz_token}`} target="_blank" className="pointer-events-auto">
                                        <Button variant="ghost" size="sm">
                                            <ExternalLink className="w-4 h-4" />
                                        </Button>
                                    </Link>
                                </CardFooter>
                            </Card>
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    )
}
