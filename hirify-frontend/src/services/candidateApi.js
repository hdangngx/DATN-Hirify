// Compatibility facade for existing pages. Backend operations live in one place:
// candidateService.js. New code should import candidateService directly.
import candidateService from './candidateService'

const candidateApi = {
  getProfile: candidateService.getProfile,
  updateProfile: candidateService.updateProfile,
  getResumes: candidateService.getMyResumes,
  getMyResumes: candidateService.getMyResumes,
  createResume: candidateService.createResume,
  uploadResume: candidateService.uploadResume,
  updateResume: candidateService.updateResume,
  deleteResume: candidateService.deleteResume,
  parseResume: candidateService.parseResume,
  autofillProfileFromCv: candidateService.autoFillProfileFromCv,
  getSkills: candidateService.getAllSkills,
}

export default candidateApi
