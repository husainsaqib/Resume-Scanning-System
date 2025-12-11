import mysql.connector
from datetime import datetime
import json

class Database:
    def __init__(self, host='localhost', user='root', password='', database='resume_screener'):
        self.config = {
            'host': host,
            'user': user,
            'password': password,
            'database': database
        }
        self.init_database()
    
    def get_connection(self):
        return mysql.connector.connect(**self.config)
    
    def init_database(self):
        """Create database and tables if they don't exist"""
        try:
            # Connect without database to create it
            conn = mysql.connector.connect(
                host=self.config['host'],
                user=self.config['user'],
                password=self.config['password']
            )
            cursor = conn.cursor()
            
            # Create database
            cursor.execute(f"CREATE DATABASE IF NOT EXISTS {self.config['database']}")
            cursor.close()
            conn.close()
            
            # Connect to database and create tables
            conn = self.get_connection()
            cursor = conn.cursor()
            
            # Create resumes table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS resumes (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    candidate_name VARCHAR(255),
                    email VARCHAR(255),
                    phone VARCHAR(50),
                    skills TEXT,
                    total_skills INT,
                    experience_years INT,
                    match_score FLOAT,
                    missing_skills TEXT,
                    resume_text TEXT,
                    job_description TEXT,
                    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            # Create analytics table for tracking
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS analytics (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    total_resumes INT DEFAULT 0,
                    avg_match_score FLOAT DEFAULT 0,
                    most_common_skills TEXT,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            ''')
            
            conn.commit()
            cursor.close()
            conn.close()
            
            print("Database initialized successfully!")
            
        except mysql.connector.Error as err:
            print(f"Database error: {err}")
    
    def save_resume_analysis(self, analysis_data):
        """Save resume analysis to database"""
        try:
            conn = self.get_connection()
            cursor = conn.cursor()
            
            query = '''
                INSERT INTO resumes 
                (candidate_name, email, phone, skills, total_skills, 
                 experience_years, match_score, missing_skills, resume_text, job_description)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            '''
            
            values = (
                analysis_data.get('candidate_name', 'Unknown'),
                analysis_data.get('email', ''),
                analysis_data.get('phone', ''),
                json.dumps(analysis_data.get('skills', {})),
                analysis_data.get('total_skills', 0),
                analysis_data.get('experience_years', 0),
                analysis_data.get('match_score', 0),
                json.dumps(analysis_data.get('missing_skills', [])),
                analysis_data.get('resume_text', ''),
                analysis_data.get('job_description', '')
            )
            
            cursor.execute(query, values)
            conn.commit()
            
            resume_id = cursor.lastrowid
            
            cursor.close()
            conn.close()
            
            return resume_id
            
        except mysql.connector.Error as err:
            print(f"Error saving resume: {err}")
            return None
    
    def get_all_resumes(self, limit=50):
        """Fetch all resume records"""
        try:
            conn = self.get_connection()
            cursor = conn.cursor(dictionary=True)
            
            query = '''
                SELECT id, candidate_name, email, phone, total_skills, 
                       experience_years, match_score, uploaded_at
                FROM resumes 
                ORDER BY uploaded_at DESC 
                LIMIT %s
            '''
            
            cursor.execute(query, (limit,))
            results = cursor.fetchall()
            
            cursor.close()
            conn.close()
            
            return results
            
        except mysql.connector.Error as err:
            print(f"Error fetching resumes: {err}")
            return []
    
    def get_resume_by_id(self, resume_id):
        """Fetch single resume by ID"""
        try:
            conn = self.get_connection()
            cursor = conn.cursor(dictionary=True)
            
            query = 'SELECT * FROM resumes WHERE id = %s'
            cursor.execute(query, (resume_id,))
            result = cursor.fetchone()
            
            if result:
                # Parse JSON fields
                result['skills'] = json.loads(result['skills'])
                result['missing_skills'] = json.loads(result['missing_skills'])
            
            cursor.close()
            conn.close()
            
            return result
            
        except mysql.connector.Error as err:
            print(f"Error fetching resume: {err}")
            return None
    
    def get_dashboard_stats(self):
        """Get statistics for dashboard"""
        try:
            conn = self.get_connection()
            cursor = conn.cursor(dictionary=True)
            
            # Total resumes
            cursor.execute('SELECT COUNT(*) as total FROM resumes')
            total_resumes = cursor.fetchone()['total']
            
            # Average match score
            cursor.execute('SELECT AVG(match_score) as avg_score FROM resumes WHERE match_score > 0')
            avg_score = cursor.fetchone()['avg_score'] or 0
            
            # Top skills (most frequent)
            cursor.execute('SELECT skills FROM resumes')
            all_skills = cursor.fetchall()
            
            skill_count = {}
            for row in all_skills:
                try:
                    skills_dict = json.loads(row['skills'])
                    for category, skills in skills_dict.items():
                        for skill in skills:
                            skill_count[skill] = skill_count.get(skill, 0) + 1
                except:
                    continue
            
            # Sort skills by frequency
            top_skills = sorted(skill_count.items(), key=lambda x: x[1], reverse=True)[:10]
            
            cursor.close()
            conn.close()
            
            return {
                'total_resumes': total_resumes,
                'avg_match_score': round(avg_score, 2),
                'top_skills': top_skills
            }
            
        except mysql.connector.Error as err:
            print(f"Error fetching stats: {err}")
            return None