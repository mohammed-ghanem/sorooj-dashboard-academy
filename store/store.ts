// store/store.ts
import { configureStore } from "@reduxjs/toolkit";
import appReducer from "./app/appSlice";
import { privacyPolicyApi } from "./settings/privacyPolicyApi";
import { adminsApi } from "./admins/adminsApi";
import { cohortsApi } from "./cohorts/cohortsApi";
import { academicYearsApi } from "./academicYears/academicYearsApi";
import { studyTermsApi } from "./studyTerms/studyTermsApi";
import { rolesApi } from "./roles/rolesApi";
import { permissionsApi } from "./permissions/permissionsApi";
import { authApi } from "./auth/authApi";
import { contactsApi } from "./settings/contactsApi";
import { termsAndConditionsApi } from "./settings/termsAndConditions";
import { deleteAccountApi } from "./settings/deleteAcoount";
import { subjectsApi } from "./subjects/subjectsApi";
import { studentsApi } from "./students/studentsApi";
import { appContactsApi } from "./settings/appContactsApi";
import { doctorsApi } from "./doctors/doctorsApi";
import { liveBroadcastApi } from "./liveBroadcast/liveBroadcastApi";
import { lessonsApi } from "./lessons/lessonsApi";
import { lessonExamsApi } from "./lessonExams/lessonExamsApi";
import { subjectExamsApi } from "./subjectExams/subjectExamsApi";
import { lessonVideosApi } from "./lessonVideos/lessonVideosApi";
import { videoExamsApi } from "./videoExams/videoExamsApi";
import { examArticleReviewsApi } from "./examArticleReviews/examArticleReviewsApi";
import { examAttemptRequestsApi } from "./examAttemptRequests/examAttemptRequestsApi";
import { scientificTrackCategoriesApi } from "./scientificTrackCategories/scientificTrackCategoriesApi";
import { scientificTrackSubjectsApi } from "./scientificTrackSubjects/scientificTrackSubjectsApi";
import { scientificTrackSubjectExamsApi } from "./scientificTrackSubjectExams/scientificTrackSubjectExamsApi";
import { bookCategoriesApi } from "./bookCategories/bookCategoriesApi";
import { booksApi } from "./books/booksApi";
import { swapOrderApi } from "./swapOrder/swapOrderApi";
import { statisticsApi } from "./statistics/statisticsApi";
import { activityLogsApi } from "./activityLogs/activityLogsApi";
import {
  homeFeaturesApi,
  homeGoalsApi,
  homeMethodologiesApi,
  homeStudyLevelsApi,
} from "./homePage/homePageApis";



export const store = configureStore({
  reducer: {
    app: appReducer,
    [privacyPolicyApi.reducerPath]: privacyPolicyApi.reducer,
    [appContactsApi.reducerPath]: appContactsApi.reducer,
    [termsAndConditionsApi.reducerPath]: termsAndConditionsApi.reducer,
    [deleteAccountApi.reducerPath]: deleteAccountApi.reducer,
    [adminsApi.reducerPath]: adminsApi.reducer,
    [cohortsApi.reducerPath]: cohortsApi.reducer,
    [academicYearsApi.reducerPath]: academicYearsApi.reducer,
    [studyTermsApi.reducerPath]: studyTermsApi.reducer,
    [permissionsApi.reducerPath]: permissionsApi.reducer,
    [rolesApi.reducerPath]: rolesApi.reducer,
    [authApi.reducerPath]: authApi.reducer,
    [contactsApi.reducerPath]: contactsApi.reducer,
    [subjectsApi.reducerPath]: subjectsApi.reducer,
    [studentsApi.reducerPath]: studentsApi.reducer,
    [doctorsApi.reducerPath]: doctorsApi.reducer,
    [liveBroadcastApi.reducerPath]: liveBroadcastApi.reducer,
    [lessonsApi.reducerPath]: lessonsApi.reducer,
    [lessonExamsApi.reducerPath]: lessonExamsApi.reducer,
    [subjectExamsApi.reducerPath]: subjectExamsApi.reducer,
    [lessonVideosApi.reducerPath]: lessonVideosApi.reducer,
    [videoExamsApi.reducerPath]: videoExamsApi.reducer,
    [examArticleReviewsApi.reducerPath]: examArticleReviewsApi.reducer,
    [examAttemptRequestsApi.reducerPath]: examAttemptRequestsApi.reducer,
    [scientificTrackCategoriesApi.reducerPath]:
      scientificTrackCategoriesApi.reducer,
    [scientificTrackSubjectsApi.reducerPath]:
      scientificTrackSubjectsApi.reducer,
    [scientificTrackSubjectExamsApi.reducerPath]:
      scientificTrackSubjectExamsApi.reducer,
    [bookCategoriesApi.reducerPath]: bookCategoriesApi.reducer,
    [booksApi.reducerPath]: booksApi.reducer,
    [swapOrderApi.reducerPath]: swapOrderApi.reducer,
    [statisticsApi.reducerPath]: statisticsApi.reducer,
    [activityLogsApi.reducerPath]: activityLogsApi.reducer,
    [homeFeaturesApi.reducerPath]: homeFeaturesApi.reducer,
    [homeGoalsApi.reducerPath]: homeGoalsApi.reducer,
    [homeMethodologiesApi.reducerPath]: homeMethodologiesApi.reducer,
    [homeStudyLevelsApi.reducerPath]: homeStudyLevelsApi.reducer,
  },

  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      privacyPolicyApi.middleware ,
      appContactsApi.middleware,
      termsAndConditionsApi.middleware,
      deleteAccountApi.middleware,
      adminsApi.middleware,
      cohortsApi.middleware,
      academicYearsApi.middleware,
      studyTermsApi.middleware,
      rolesApi.middleware,
      permissionsApi.middleware,
      authApi.middleware,
      contactsApi.middleware,
      subjectsApi.middleware,
      studentsApi.middleware,
      doctorsApi.middleware,
      liveBroadcastApi.middleware,
      lessonsApi.middleware,
      lessonExamsApi.middleware,
      subjectExamsApi.middleware,
      lessonVideosApi.middleware,
      videoExamsApi.middleware,
      examArticleReviewsApi.middleware,
      examAttemptRequestsApi.middleware,
      scientificTrackCategoriesApi.middleware,
      scientificTrackSubjectsApi.middleware,
      scientificTrackSubjectExamsApi.middleware,
      bookCategoriesApi.middleware,
      booksApi.middleware,
      swapOrderApi.middleware,
      statisticsApi.middleware,
      activityLogsApi.middleware,
      homeFeaturesApi.middleware,
      homeGoalsApi.middleware,
      homeMethodologiesApi.middleware,
      homeStudyLevelsApi.middleware,
      ),
   
});

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch;