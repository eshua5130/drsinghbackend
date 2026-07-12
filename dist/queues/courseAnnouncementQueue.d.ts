export interface CourseAnnouncementJobData {
    courseId: string;
    title: string;
    duration: string;
    category: string;
    type: string;
    discount?: number;
    discountValidTill?: string;
    startDate?: string;
    endDate?: string;
}
export declare function enqueueCourseAnnouncement(data: CourseAnnouncementJobData): Promise<void>;
//# sourceMappingURL=courseAnnouncementQueue.d.ts.map