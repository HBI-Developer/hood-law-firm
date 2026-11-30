import { useState } from "react";
import JobDetailsDialog from "../JobDetailsDialog";
import JobsList from "../JobsList";

export default function JobsSection() {
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  return (
    <>
      <JobsList onApply={setSelectedJob} />
      <JobDetailsDialog
        job={selectedJob}
        isOpen={!!selectedJob}
        onClose={() => setSelectedJob(null)}
      />
    </>
  );
}
