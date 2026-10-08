import PageHeader from '../../components/PageHeader'
import JobCard from '../../components/JobCard'
import { jobs } from '../../data/mockData'

export default function SavedJobs() { return <div><PageHeader eyebrow="Danh sách cá nhân" title="Việc làm đã lưu" description="Lưu lại cơ hội bạn quan tâm để xem và ứng tuyển sau." /><div className="grid gap-5 xl:grid-cols-2">{jobs.slice(1,5).map((job) => <JobCard key={job.id} job={job} />)}</div></div> }
