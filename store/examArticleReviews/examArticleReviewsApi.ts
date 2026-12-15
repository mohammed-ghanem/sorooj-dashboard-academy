/* eslint-disable @typescript-eslint/no-explicit-any */
import { createApi } from "@reduxjs/toolkit/query/react";
import { axiosBaseQuery } from "../base/axiosBaseQuery";
import type { IExamArticleReview } from "@/types/examArticleReview";
import {
  pickExamArticleReviewFromResponse,
  pickExamArticleReviewsListFromResponse,
} from "@/store/utils/pickExamArticleReviewFromResponse";

function normalizeStudent(item: any) {
  return {
    id: Number(item?.id ?? 0),
    name: String(item?.name ?? ""),
    email: String(item?.email ?? ""),
  };
}

function normalizeExam(item: any) {
  return {
    title: String(item?.title ?? ""),
    examable_label: String(item?.examable_label ?? ""),
  };
}

function normalizeReviewer(item: any): IExamArticleReview["reviewer"] {
  const raw =
    item?.reviewer ?? item?.reviewed_by ?? item?.reviewer_user;

  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const nested = raw.user && typeof raw.user === "object" ? raw.user : null;
    const name = String(raw.name ?? raw.full_name ?? nested?.name ?? "");
    const email = String(raw.email ?? nested?.email ?? "");
    const id = Number(raw.id ?? nested?.id ?? 0);
    if (!name && !email && !id) return null;
    return { id, name, email };
  }

  const name = String(item?.reviewer_name ?? item?.reviewed_by_name ?? "");
  if (!name) return null;
  return { id: 0, name, email: "" };
}

function questionTextFromItem(item: any): string {
  const question = item?.question ?? item?.exam_question ?? item?.attempt_question;
  if (typeof question === "string") return question;
  return String(
    item?.question_text ??
      question?.question_text ??
      item?.exam_question?.question_text ??
      item?.attempt_question?.question_text ??
      "",
  );
}

function articleAnswerFromItem(item: any): string {
  return String(
    item?.article_answer ??
      item?.answer ??
      item?.student_answer ??
      item?.essay_answer ??
      item?.attempt_answer?.article_answer ??
      item?.attempt_answer?.answer ??
      "",
  );
}

function normalizeExamArticleReview(item: any): IExamArticleReview {
  const marksAwarded = item?.marks_awarded;
  return {
    id: Number(item?.id),
    exam_attempt_id: Number(item?.exam_attempt_id ?? 0),
    attempt_status: String(item?.attempt_status ?? ""),
    trans_attempt_status: String(item?.trans_attempt_status ?? ""),
    article_review_status: String(item?.article_review_status ?? ""),
    trans_article_review_status: String(
      item?.trans_article_review_status ?? "",
    ),
    question_text: questionTextFromItem(item),
    article_answer: articleAnswerFromItem(item),
    marks_possible: Number(item?.marks_possible ?? 0),
    marks_awarded:
      marksAwarded === null || marksAwarded === undefined
        ? null
        : Number(marksAwarded),
    submitted_at: String(item?.submitted_at ?? ""),
    student: normalizeStudent(item?.student ?? {}),
    reviewer: normalizeReviewer(item),
    exam: normalizeExam(item?.exam ?? {}),
    is_correct:
      item?.is_correct === null || item?.is_correct === undefined
        ? null
        : item?.is_correct === true || Number(item?.is_correct) === 1,
  };
}

export const examArticleReviewsApi = createApi({
  reducerPath: "examArticleReviewsApi",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["ExamArticleReviews"],
  endpoints: (builder) => ({
    getExamArticleReviews: builder.query<IExamArticleReview[], void>({
      async queryFn(_arg, _queryApi, _extraOptions, baseQuery) {
        // First request with limit: 0, page: 0
        const firstResult = await baseQuery({
          url: "/exam-article-reviews",
          method: "get",
          params: {
            page: 0,
            limit: 0,
            per_page: 0,
          },
        });

        if (firstResult.error) {
          return { error: firstResult.error as any };
        }

        const body = firstResult.data as any;
        let allRaw = pickExamArticleReviewsListFromResponse(body);

        // If backend paginated despite limit=0 (e.g. meta.last_page > 1 and total > items received)
        const meta = body?.meta ?? body?.data?.meta;
        const lastPage = Number(meta?.last_page ?? 1);
        const total = Number(meta?.total ?? allRaw.length);

        if (lastPage > 1 && allRaw.length < total) {
          const promises = [];
          for (let p = 2; p <= lastPage; p++) {
            promises.push(
              baseQuery({
                url: "/exam-article-reviews",
                method: "get",
                params: {
                  page: p,
                  limit: 0,
                  per_page: 0,
                },
              }),
            );
          }

          const results = await Promise.all(promises);
          for (const res of results) {
            if (res.data) {
              const pageItems = pickExamArticleReviewsListFromResponse(res.data);
              allRaw = allRaw.concat(pageItems);
            }
          }
        }

        // Deduplicate in case of overlapping rows
        const seen = new Set<number>();
        const uniqueRaw: any[] = [];
        for (const item of allRaw) {
          const id = Number(item?.id);
          if (id && !seen.has(id)) {
            seen.add(id);
            uniqueRaw.push(item);
          } else if (!id) {
            uniqueRaw.push(item);
          }
        }

        const normalized = uniqueRaw.map((row) => normalizeExamArticleReview(row));
        return { data: normalized };
      },
      providesTags: [{ type: "ExamArticleReviews", id: "LIST" }],
    }),

    getExamArticleReview: builder.query<IExamArticleReview, number>({
      query: (id) => ({
        url: `/exam-article-reviews/${id}`,
        method: "get",
      }),
      transformResponse: (response: any) => {
        const raw = pickExamArticleReviewFromResponse(response);
        if (!raw || raw?.id == null) {
          throw new Error("Exam article review not found");
        }
        return normalizeExamArticleReview(raw);
      },
      providesTags: (_result, _error, id) => [
        { type: "ExamArticleReviews", id },
      ],
    }),

    reviewExamArticle: builder.mutation<
      { message: string },
      { id: number; is_correct: 0 | 1 }
    >({
      query: ({ id, is_correct }) => {
        const fd = new FormData();
        fd.append("is_correct", String(is_correct));
        return {
          url: `/exam-article-reviews/${id}/review`,
          method: "post",
          data: fd,
        };
      },
      invalidatesTags: (_result, _error, { id }) => [
        { type: "ExamArticleReviews", id: "LIST" },
        { type: "ExamArticleReviews", id },
      ],
    }),
  }),
});

export const {
  useGetExamArticleReviewsQuery,
  useGetExamArticleReviewQuery,
  useReviewExamArticleMutation,
} = examArticleReviewsApi;
