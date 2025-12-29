'use client';

import { useEffect, useState } from "react"
import api from "@/lib/api"
import { Button } from "@/components/ui/button"
import { ArrowLeft, User, Mail, Trophy, FileText, Search, Download } from "lucide-react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { motion } from "framer-motion"

interface Submission {
    id: number
    student_name: string
    student_email: string
    score: number
    total_marks: number
    submitted_at: string
}

interface QuizDetails {
    id: number
    title: string
    quiz_type: string
}

export default function QuizDetailsPage({ params }: { params: { id: string } }) {
    const [submissions, setSubmissions] = useState<Submission[]>([])
    const [quiz, setQuiz] = useState<QuizDetails | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string>("")
    const [searchQuery, setSearchQuery] = useState("")

    useEffect(() => {
        const fetchDetails = async () => {
            try {
                // Fetch submissions
                // Assuming the endpoint is /quizzes/:id/submissions
                // Also fetching quiz details if possible, or extracting from previous page logic (but safer to fetch)
                // If backend doesn't support fetching single quiz details easily without list, we might just show ID orgeneric title initially.
                // Let's try to fetch submissions.

                const res = await api.get(`/submissions/${params.id}/submissions`)
                // success
                setSubmissions(res.data.submissions || [])
                setQuiz(res.data.quiz || { id: Number(params.id), title: "Quiz Details", quiz_type: "Unknown" })
            } catch (err: any) {
                setError(err?.response?.data?.message || 'Failed to load submissions')
                // console.error(err)
            } finally {
                setLoading(false)
            }
        }

        if (params.id) {
            fetchDetails()
        }
    }, [params.id])

    const filteredSubmissions = submissions.filter(sub =>
        sub.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        sub.student_email.toLowerCase().includes(searchQuery.toLowerCase())
    )

    if (loading) return (
        <div className="flex justify-center items-center min-h-[50vh]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
    )

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Link href="/dashboard">
                    <Button variant="ghost" size="sm" className="h-10 w-10 p-0">
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{quiz?.title || 'Quiz Details'}</h1>
                    <p className="text-muted-foreground">View all student submissions and performance</p>
                </div>
            </div>

            {error && (
                <div className="text-destructive bg-destructive/10 border border-destructive/30 p-3 rounded-md">
                    {error}
                </div>
            )}

            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <CardTitle>Student Submissions ({submissions.length})</CardTitle>
                        <div className="relative w-full sm:w-64">
                            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search by name or email..."
                                className="pl-8"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {filteredSubmissions.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                            {searchQuery ? "No matching submissions found." : "No submissions yet."}
                        </div>
                    ) : (
                        <div className="rounded-md border">
                            <div className="grid grid-cols-12 gap-4 p-4 font-medium border-b bg-muted/50 text-sm">
                                <div className="col-span-4 sm:col-span-3">Student</div>
                                <div className="col-span-5 sm:col-span-4">Email</div>
                                <div className="col-span-3 sm:col-span-3 text-right sm:text-left">Score</div>
                                <div className="col-span-2 hidden sm:block text-right">Date</div>
                            </div>
                            <div className="divide-y">
                                {filteredSubmissions.map((sub, i) => (
                                    <motion.div
                                        key={sub.id}
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ delay: i * 0.05 }}
                                        className="grid grid-cols-12 gap-4 p-4 text-sm items-center hover:bg-muted/30 transition-colors"
                                    >
                                        <div className="col-span-4 sm:col-span-3 font-medium truncate flex items-center gap-2">
                                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs shrink-0">
                                                {sub.student_name.charAt(0).toUpperCase()}
                                            </div>
                                            <span className="truncate">{sub.student_name}</span>
                                        </div>
                                        <div className="col-span-5 sm:col-span-4 truncate text-muted-foreground">
                                            {sub.student_email}
                                        </div>
                                        <div className="col-span-3 sm:col-span-3 text-right sm:text-left font-mono">
                                            <span className={
                                                (sub.score / sub.total_marks) >= 0.7 ? "text-green-600 font-bold" :
                                                    (sub.score / sub.total_marks) >= 0.4 ? "text-yellow-600 font-bold" :
                                                        "text-red-600 font-bold"
                                            }>
                                                {sub.score}
                                            </span>
                                            <span className="text-muted-foreground"> / {sub.total_marks}</span>
                                        </div>
                                        <div className="col-span-2 hidden sm:block text-right text-muted-foreground text-xs">
                                            {new Date(sub.submitted_at).toLocaleDateString()}
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
