import spacy
import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import PyPDF2
import docx

class ResumeParser:
    def __init__(self):
        self.nlp = spacy.load("en_core_web_sm")
        
        # Predefined skill categories (expand based on your needs)
        self.skill_database = {
            'programming': ['python', 'java', 'javascript', 'c++', 'c#', 'ruby', 'go', 'rust', 'php', 'swift', 'kotlin'],
            'data_science': ['machine learning', 'deep learning', 'tensorflow', 'pytorch', 'scikit-learn', 'pandas', 'numpy', 'data analysis', 'statistics'],
            'databases': ['sql', 'mysql', 'postgresql', 'mongodb', 'redis', 'oracle', 'sql server', 'nosql'],
            'web_dev': ['html', 'css', 'react', 'angular', 'vue', 'nodejs', 'express', 'django', 'flask', 'fastapi'],
            'cloud': ['aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'jenkins', 'ci/cd'],
            'analytics': ['power bi', 'tableau', 'excel', 'data visualization', 'looker', 'qlik'],
            'soft_skills': ['communication', 'leadership', 'teamwork', 'problem solving', 'agile', 'scrum']
        }
        
    def extract_text_from_pdf(self, pdf_path):
        """Extract text from PDF resume"""
        try:
            with open(pdf_path, 'rb') as file:
                reader = PyPDF2.PdfReader(file)
                text = ""
                for page in reader.pages:
                    text += page.extract_text()
                return text
        except Exception as e:
            return f"Error extracting PDF: {str(e)}"
    
    def extract_text_from_docx(self, docx_path):
        """Extract text from DOCX resume"""
        try:
            doc = docx.Document(docx_path)
            text = "\n".join([para.text for para in doc.paragraphs])
            return text
        except Exception as e:
            return f"Error extracting DOCX: {str(e)}"
    
    def extract_email(self, text):
        """Extract email using regex"""
        email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
        emails = re.findall(email_pattern, text)
        return emails[0] if emails else None
    
    def extract_phone(self, text):
        """Extract phone number using regex"""
        phone_pattern = r'\b(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b'
        phones = re.findall(phone_pattern, text)
        return phones[0] if phones else None
    
    def extract_skills(self, text):
        """Extract skills from resume text using NLP and keyword matching"""
        text_lower = text.lower()
        extracted_skills = {}
        
        # Check each skill category
        for category, skills in self.skill_database.items():
            found_skills = []
            for skill in skills:
                # Use word boundaries to avoid partial matches
                pattern = r'\b' + re.escape(skill.lower()) + r'\b'
                if re.search(pattern, text_lower):
                    found_skills.append(skill)
            
            if found_skills:
                extracted_skills[category] = found_skills
        
        return extracted_skills
    
    def extract_experience_years(self, text):
        """Extract years of experience using regex patterns"""
        patterns = [
            r'(\d+)\+?\s*(?:years?|yrs?)\s*(?:of)?\s*experience',
            r'experience\s*(?:of)?\s*(\d+)\+?\s*(?:years?|yrs?)',
        ]
        
        for pattern in patterns:
            match = re.search(pattern, text.lower())
            if match:
                return int(match.group(1))
        return 0
    
    def calculate_match_score(self, resume_text, job_description):
        """Calculate similarity score between resume and job description using TF-IDF"""
        if not job_description or not resume_text:
            return 0
        
        documents = [resume_text.lower(), job_description.lower()]
        
        # Create TF-IDF vectors
        vectorizer = TfidfVectorizer(stop_words='english')
        tfidf_matrix = vectorizer.fit_transform(documents)
        
        # Calculate cosine similarity
        similarity = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
        
        return round(similarity * 100, 2)
    
    def find_missing_skills(self, resume_skills, job_description):
        """Find skills mentioned in JD but missing from resume"""
        jd_lower = job_description.lower()
        missing_skills = []
        
        # Flatten all skills from resume
        resume_skill_list = []
        for category_skills in resume_skills.values():
            resume_skill_list.extend([s.lower() for s in category_skills])
        
        # Check all skills in database
        for category, skills in self.skill_database.items():
            for skill in skills:
                pattern = r'\b' + re.escape(skill.lower()) + r'\b'
                if re.search(pattern, jd_lower) and skill.lower() not in resume_skill_list:
                    missing_skills.append(skill)
        
        return missing_skills
    
    def analyze_resume(self, file_path, job_description=""):
        """Main method to analyze resume"""
        # Extract text based on file type
        if file_path.endswith('.pdf'):
            text = self.extract_text_from_pdf(file_path)
        elif file_path.endswith('.docx'):
            text = self.extract_text_from_docx(file_path)
        else:
            return {"error": "Unsupported file format"}
        
        # Extract information
        email = self.extract_email(text)
        phone = self.extract_phone(text)
        skills = self.extract_skills(text)
        experience_years = self.extract_experience_years(text)
        
        # Calculate match score if JD provided
        match_score = 0
        missing_skills = []
        if job_description:
            match_score = self.calculate_match_score(text, job_description)
            missing_skills = self.find_missing_skills(skills, job_description)
        
        # Prepare results
        results = {
            'email': email,
            'phone': phone,
            'skills': skills,
            'total_skills': sum(len(s) for s in skills.values()),
            'experience_years': experience_years,
            'match_score': match_score,
            'missing_skills': missing_skills,
            'resume_text': text[:500] + "..." if len(text) > 500 else text  # Preview
        }
        
        return results