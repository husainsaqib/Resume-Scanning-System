from flask import Flask, render_template, request, jsonify, redirect, url_for
from werkzeug.utils import secure_filename
import os
from resume_parser import ResumeParser
from models import Database

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = 'static/uploads'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size
app.config['ALLOWED_EXTENSIONS'] = {'pdf', 'docx'}

# Initialize components
parser = ResumeParser()
db = Database(host='localhost', user='root', password='your_password', database='resume_screener')

# Ensure upload folder exists
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in app.config['ALLOWED_EXTENSIONS']

@app.route('/')
def index():
    """Home page with upload form"""
    return render_template('index.html')

@app.route('/upload', methods=['POST'])
def upload_resume():
    """Handle resume upload and analysis"""
    try:
        # Check if file is present
        if 'resume' not in request.files:
            return jsonify({'error': 'No file uploaded'}), 400
        
        file = request.files['resume']
        
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if not allowed_file(file.filename):
            return jsonify({'error': 'Invalid file format. Only PDF and DOCX allowed'}), 400
        
        # Save file
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # Get job description from form
        job_description = request.form.get('job_description', '')
        candidate_name = request.form.get('candidate_name', 'Unknown')
        
        # Analyze resume
        analysis = parser.analyze_resume(filepath, job_description)
        
        # Add candidate name
        analysis['candidate_name'] = candidate_name
        analysis['job_description'] = job_description
        
        # Save to database
        resume_id = db.save_resume_analysis(analysis)
        
        # Clean up uploaded file
        os.remove(filepath)
        
        # Return analysis results
        return jsonify({
            'success': True,
            'resume_id': resume_id,
            'analysis': analysis
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/results/<int:resume_id>')
def show_results(resume_id):
    """Display analysis results"""
    resume_data = db.get_resume_by_id(resume_id)
    
    if not resume_data:
        return "Resume not found", 404
    
    return render_template('results.html', data=resume_data)

@app.route('/dashboard')
def dashboard():
    """Admin dashboard showing all resumes"""
    resumes = db.get_all_resumes(limit=100)
    stats = db.get_dashboard_stats()
    
    return render_template('dashboard.html', resumes=resumes, stats=stats)

@app.route('/api/resumes', methods=['GET'])
def get_resumes_api():
    """API endpoint to get all resumes"""
    resumes = db.get_all_resumes(limit=100)
    return jsonify(resumes)

@app.route('/api/resume/<int:resume_id>', methods=['GET'])
def get_resume_api(resume_id):
    """API endpoint to get single resume"""
    resume = db.get_resume_by_id(resume_id)
    
    if not resume:
        return jsonify({'error': 'Resume not found'}), 404
    
    return jsonify(resume)

@app.route('/api/stats', methods=['GET'])
def get_stats_api():
    """API endpoint for dashboard statistics"""
    stats = db.get_dashboard_stats()
    return jsonify(stats)

@app.errorhandler(413)
def too_large(e):
    return jsonify({'error': 'File too large. Maximum size is 16MB'}), 413

@app.errorhandler(500)
def internal_error(e):
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    print("Starting Resume Screening Application...")
    print("Visit: http://localhost:5000")
    app.run(debug=True, port=5000)