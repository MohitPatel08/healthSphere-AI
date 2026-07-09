"""
PDF Generation Service for HealthSphere
Generates professional PDF reports with ReportLab
"""

import io
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.enums import TA_CENTER, TA_LEFT

def generate_pdf_report(report_data, report_type, username):
    """Generate a comprehensive PDF report"""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=50, leftMargin=50, topMargin=50, bottomMargin=50)
    
    # Styles
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name='ReportTitle', fontSize=24, spaceAfter=20, alignment=TA_CENTER, textColor=colors.HexColor('#4a5a47'), fontName='Helvetica-Bold'))
    styles.add(ParagraphStyle(name='ReportSubtitle', fontSize=12, spaceAfter=30, alignment=TA_CENTER, textColor=colors.HexColor('#7a8a77')))
    styles.add(ParagraphStyle(name='SectionTitle', fontSize=14, spaceBefore=20, spaceAfter=10, textColor=colors.HexColor('#4a5a47'), fontName='Helvetica-Bold'))
    styles.add(ParagraphStyle(name='SubSectionTitle', fontSize=12, spaceBefore=15, spaceAfter=8, textColor=colors.HexColor('#5a6c57'), fontName='Helvetica-Bold'))
    styles.add(ParagraphStyle(name='BodyText', fontSize=11, spaceAfter=8, textColor=colors.HexColor('#4a5a47'), leading=16))
    styles.add(ParagraphStyle(name='InsightText', fontSize=11, spaceAfter=6, textColor=colors.HexColor('#5a6c57'), leftIndent=20, leading=16))
    styles.add(ParagraphStyle(name='WarningText', fontSize=11, spaceAfter=6, textColor=colors.HexColor('#b45555'), leftIndent=20, leading=16))
    styles.add(ParagraphStyle(name='PositiveText', fontSize=11, spaceAfter=6, textColor=colors.HexColor('#4a8a4a'), leftIndent=20, leading=16))
    styles.add(ParagraphStyle(name='SmallText', fontSize=9, textColor=colors.HexColor('#8a9a87')))
    styles.add(ParagraphStyle(name='Footer', fontSize=10, alignment=TA_CENTER, textColor=colors.HexColor('#8a9a87')))
    styles.add(ParagraphStyle(name='DayHeader', fontSize=12, spaceBefore=15, spaceAfter=8, textColor=colors.HexColor('#4a5a47'), fontName='Helvetica-Bold', backColor=colors.HexColor('#f5f0e8')))
    styles.add(ParagraphStyle(name='ClinicalNote', fontSize=10, spaceAfter=4, textColor=colors.HexColor('#666666'), leftIndent=15, leading=14, fontName='Helvetica-Oblique'))
    
    story = []
    
    # Header
    title_map = {'daily': 'Daily Wellness Report', 'weekly': 'Weekly Clinical Report', 'monthly': 'Monthly Wellness Report'}
    story.append(Paragraph(f"🌿 HealthSphere", styles['ReportTitle']))
    story.append(Paragraph(title_map.get(report_type, 'Wellness Report'), styles['ReportSubtitle']))
    
    # Report Info
    story.append(Paragraph(f"<b>Client ID:</b> {username}", styles['BodyText']))
    story.append(Paragraph(f"<b>Generated:</b> {datetime.utcnow().strftime('%B %d, %Y at %I:%M %p')}", styles['BodyText']))
    
    if report_type == 'daily':
        story.append(Paragraph(f"<b>Report Date:</b> {report_data.get('formatted_date', 'N/A')}", styles['BodyText']))
    else:
        start = report_data.get('start_date', '')[:10]
        end = report_data.get('end_date', '')[:10]
        story.append(Paragraph(f"<b>Period:</b> {start} to {end}", styles['BodyText']))
    
    story.append(Spacer(1, 20))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e8e0d8')))
    story.append(Spacer(1, 20))
    
    # For weekly reports with detailed day-wise analysis
    if report_type == 'weekly' and 'daily_analyses' in report_data:
        # Clinical Summary Section
        clinical_summary = report_data.get('clinical_summary', {})
        
        story.append(Paragraph("📋 CLINICAL SUMMARY", styles['SectionTitle']))
        story.append(Spacer(1, 10))
        
        # Overview
        if clinical_summary.get('overview'):
            story.append(Paragraph(f"<b>Overview:</b> {clinical_summary['overview']}", styles['BodyText']))
        
        # Mood Trajectory
        if clinical_summary.get('mood_trajectory'):
            story.append(Paragraph(f"<b>Mood Trajectory:</b> {clinical_summary['mood_trajectory']}", styles['BodyText']))
        
        # Risk Assessment
        if clinical_summary.get('risk_assessment'):
            risk_text = clinical_summary['risk_assessment']
            risk_style = styles['WarningText'] if 'HIGH' in risk_text or 'ELEVATED' in risk_text else styles['BodyText']
            story.append(Paragraph(f"<b>Risk Assessment:</b> {risk_text}", risk_style))
        
        story.append(Spacer(1, 15))
        
        # Primary Concerns
        if clinical_summary.get('primary_concerns'):
            story.append(Paragraph("<b>Primary Concerns:</b>", styles['SubSectionTitle']))
            for concern in clinical_summary['primary_concerns']:
                severity_color = '#b45555' if concern.get('severity') in ['high', 'critical'] else '#c49a4a'
                story.append(Paragraph(f"• {concern['concern']} ({concern['frequency']}) - Severity: {concern.get('severity', 'moderate').upper()}", styles['InsightText']))
        
        # Recurring Patterns
        if clinical_summary.get('recurring_patterns'):
            story.append(Paragraph("<b>Recurring Patterns:</b>", styles['SubSectionTitle']))
            for pattern in clinical_summary['recurring_patterns']:
                story.append(Paragraph(f"• {pattern['pattern']} - {pattern['frequency']}", styles['InsightText']))
        
        # Positive Observations
        if clinical_summary.get('positive_observations'):
            story.append(Paragraph("<b>Positive Observations:</b>", styles['SubSectionTitle']))
            for obs in clinical_summary['positive_observations']:
                story.append(Paragraph(f"• {obs}", styles['PositiveText']))
        
        story.append(Spacer(1, 20))
        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e8e0d8')))
        story.append(Spacer(1, 20))
        
        # Day-by-Day Analysis
        story.append(Paragraph("📅 DAY-BY-DAY ANALYSIS", styles['SectionTitle']))
        story.append(Paragraph("<i>Detailed clinical observations for each day of the reporting period</i>", styles['SmallText']))
        story.append(Spacer(1, 15))
        
        for day_data in report_data['daily_analyses']:
            # Day Header
            story.append(Paragraph(f"  {day_data['formatted_date']}  ", styles['DayHeader']))
            
            if not day_data['has_data']:
                story.append(Paragraph("No client engagement recorded for this day.", styles['ClinicalNote']))
                story.append(Spacer(1, 10))
                continue
            
            # Mood
            if day_data['mood']:
                mood_text = f"Mood Level: {day_data['mood']['value']}/5 ({day_data['mood']['level']}) - {day_data['mood']['clinical_description']}"
                story.append(Paragraph(mood_text, styles['BodyText']))
            
            # Entry count
            story.append(Paragraph(f"Journal Entries: {day_data['entry_count']}", styles['BodyText']))
            
            # Severity indicator
            if day_data['severity_level'] != 'none':
                severity_colors = {'critical': '#b45555', 'high': '#c49a4a', 'moderate': '#7a8a77', 'mild': '#8a9a87'}
                story.append(Paragraph(f"Severity Level: {day_data['severity_level'].upper()}", styles['BodyText']))
            
            # Detected Concerns
            if day_data['detected_concerns']:
                story.append(Paragraph("Detected Concerns:", styles['InsightText']))
                for concern in day_data['detected_concerns']:
                    story.append(Paragraph(f"  - {concern['type']}: {concern['observation']} (Severity: {concern['severity']})", styles['ClinicalNote']))
            
            # Emotional Indicators
            if day_data['emotional_indicators']:
                emotions_text = ", ".join([f"{e['emotion']} ({e['intensity']})" for e in day_data['emotional_indicators']])
                story.append(Paragraph(f"Emotional Indicators: {emotions_text}", styles['InsightText']))
            
            # Stressors
            if day_data['stressors_identified']:
                stressors_text = ", ".join([s['category'] for s in day_data['stressors_identified']])
                story.append(Paragraph(f"Identified Stressors: {stressors_text}", styles['InsightText']))
            
            # Positive Indicators
            if day_data['positive_indicators']:
                for pos in day_data['positive_indicators']:
                    story.append(Paragraph(f"Positive: {pos['observation']}", styles['PositiveText']))
            
            # Clinical Notes
            if day_data['clinical_notes']:
                for note in day_data['clinical_notes']:
                    story.append(Paragraph(f"Note: {note}", styles['ClinicalNote']))
            
            story.append(Spacer(1, 15))
        
        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e8e0d8')))
        story.append(Spacer(1, 20))
        
        # Clinical Recommendations
        if clinical_summary.get('clinical_recommendations'):
            story.append(Paragraph("💡 CLINICAL RECOMMENDATIONS", styles['SectionTitle']))
            for rec in clinical_summary['clinical_recommendations']:
                story.append(Paragraph(f"• {rec}", styles['InsightText']))
            story.append(Spacer(1, 15))
        
        # Areas to Explore
        if clinical_summary.get('areas_to_explore'):
            story.append(Paragraph("🔍 SUGGESTED AREAS TO EXPLORE IN SESSION", styles['SectionTitle']))
            for area in clinical_summary['areas_to_explore']:
                story.append(Paragraph(f"• {area}", styles['InsightText']))
            story.append(Spacer(1, 15))
    
    else:
        # Standard report format for daily/monthly or backward compatibility
        # Summary Section
        story.append(Paragraph("📊 Summary", styles['SectionTitle']))
        
        summary = report_data.get('summary', {})
        summary_data = []
        
        if report_type == 'daily':
            summary_data = [
                ['Entries', str(summary.get('total_entries', 0))],
                ['Mood', f"{summary.get('mood_value', 'N/A')}/5" if summary.get('mood_value') else 'Not tracked'],
                ['Dominant Sentiment', summary.get('dominant_sentiment', 'N/A').title()]
            ]
        else:
            summary_data = [
                ['Total Entries', str(summary.get('total_entries', 0))],
                ['Days Tracked', str(summary.get('days_tracked', 0))],
                ['Average Mood', f"{summary.get('average_mood', 0)}/5"],
                ['Trend', summary.get('trend', 'stable').title()]
            ]
            if report_type == 'monthly':
                summary_data.append(['Consistency', f"{summary.get('consistency_percent', 0)}%"])
        
        if summary_data:
            t = Table(summary_data, colWidths=[200, 200])
            t.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f8f6f4')),
                ('TEXTCOLOR', (0, 0), (-1, -1), colors.HexColor('#4a5a47')),
                ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 11),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
                ('TOPPADDING', (0, 0), (-1, -1), 10),
                ('LEFTPADDING', (0, 0), (-1, -1), 15),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e8e0d8'))
            ]))
            story.append(t)
        
        story.append(Spacer(1, 20))
        
        # Mental Health Analysis Section (for backward compatibility)
        analysis = report_data.get('mental_health_analysis', {})
        if analysis:
            story.append(Paragraph("🧠 Mental Health Analysis", styles['SectionTitle']))
            
            # Risk Level
            risk_level = analysis.get('risk_level', 'low')
            risk_colors = {'low': '#4a8a4a', 'moderate': '#c49a4a', 'high': '#b45555'}
            risk_style = ParagraphStyle(name='RiskLevel', fontSize=12, textColor=colors.HexColor(risk_colors.get(risk_level, '#4a5a47')), fontName='Helvetica-Bold')
            story.append(Paragraph(f"Risk Level: {risk_level.upper()}", risk_style))
            story.append(Spacer(1, 10))
            
            # Detected Conditions
            conditions = analysis.get('conditions', [])
            if conditions:
                story.append(Paragraph("<b>Potential Concerns Detected:</b>", styles['BodyText']))
                for cond in conditions:
                    severity_color = '#b45555' if cond.get('severity') == 'high' else '#c49a4a'
                    cond_style = ParagraphStyle(name='Condition', fontSize=11, textColor=colors.HexColor(severity_color), leftIndent=20)
                    story.append(Paragraph(f"• {cond['name']} ({cond.get('severity', 'moderate')} severity) - {cond['description']}", cond_style))
                story.append(Spacer(1, 10))
            
            # Primary Concerns
            concerns = analysis.get('primary_concerns', [])
            if concerns:
                story.append(Paragraph("<b>Primary Concerns:</b>", styles['BodyText']))
                for concern in concerns:
                    story.append(Paragraph(f"• {concern}", styles['WarningText']))
                story.append(Spacer(1, 10))
            
            # Triggers
            triggers = analysis.get('triggers', [])
            if triggers:
                story.append(Paragraph("<b>Identified Triggers:</b>", styles['BodyText']))
                for trigger in triggers:
                    story.append(Paragraph(f"• {trigger['topic']} (on {trigger['date']})", styles['InsightText']))
                story.append(Spacer(1, 10))
            
            # Patterns
            patterns = analysis.get('patterns', [])
            if patterns:
                story.append(Paragraph("<b>Behavioral Patterns:</b>", styles['BodyText']))
                for pattern in patterns:
                    story.append(Paragraph(f"• {pattern}", styles['InsightText']))
                story.append(Spacer(1, 10))
            
            # Positive Factors
            positive = analysis.get('positive_factors', [])
            if positive:
                story.append(Paragraph("<b>Positive Factors:</b>", styles['BodyText']))
                for factor in positive:
                    story.append(Paragraph(f"• {factor}", styles['PositiveText']))
                story.append(Spacer(1, 10))
            
            story.append(Spacer(1, 10))
        
        # Insights Section
        insights = report_data.get('insights', [])
        if insights:
            story.append(Paragraph("✨ Personalized Insights", styles['SectionTitle']))
            for insight in insights:
                story.append(Paragraph(f"• {insight}", styles['InsightText']))
            story.append(Spacer(1, 15))
        
        # Sentiment Breakdown
        sentiment = report_data.get('sentiment_breakdown', {})
        if sentiment and any(sentiment.values()):
            story.append(Paragraph("📈 Sentiment Distribution", styles['SectionTitle']))
            sentiment_data = [
                ['Sentiment', 'Count', 'Percentage']
            ]
            total = sum(sentiment.values())
            for s, count in sentiment.items():
                pct = round(count / total * 100, 1) if total > 0 else 0
                sentiment_data.append([s.title(), str(count), f"{pct}%"])
            
            t = Table(sentiment_data, colWidths=[150, 100, 100])
            t.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4a5a47')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 10),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
                ('TOPPADDING', (0, 0), (-1, -1), 8),
                ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f8f6f4')),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e8e0d8'))
            ]))
            story.append(t)
            story.append(Spacer(1, 15))
        
        # Topics
        topics = report_data.get('topics', []) or [t[0] for t in report_data.get('top_topics', [])]
        if topics:
            story.append(Paragraph("🏷️ Topics Identified", styles['SectionTitle']))
            topics_text = ", ".join([t.title() if isinstance(t, str) else t for t in topics])
            story.append(Paragraph(topics_text, styles['BodyText']))
            story.append(Spacer(1, 15))
        
        # Recommendations
        recommendations = report_data.get('recommendations', [])
        if recommendations:
            story.append(Paragraph("💚 Recommendations", styles['SectionTitle']))
            for rec in recommendations:
                if isinstance(rec, dict):
                    story.append(Paragraph(f"<b>{rec.get('title', '')}</b>", styles['BodyText']))
                    story.append(Paragraph(rec.get('description', ''), styles['InsightText']))
                    story.append(Paragraph(f"Duration: {rec.get('duration', '')}", styles['SmallText']))
                    story.append(Spacer(1, 8))
                else:
                    story.append(Paragraph(f"• {rec}", styles['InsightText']))
            story.append(Spacer(1, 15))
    
    # Professional Help Recommendation
    analysis = report_data.get('mental_health_analysis', {}) or report_data.get('clinical_summary', {})
    risk_level = analysis.get('risk_level', 'low')
    risk_assessment = analysis.get('risk_assessment', '')
    
    if risk_level in ['moderate', 'high'] or 'HIGH' in risk_assessment or 'ELEVATED' in risk_assessment:
        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e8e0d8')))
        story.append(Spacer(1, 15))
        story.append(Paragraph("⚠️ Important Notice", styles['SectionTitle']))
        story.append(Paragraph("Based on the analysis of the client's journal entries, we recommend professional mental health support. This report is for informational purposes only and is not a clinical diagnosis.", styles['WarningText']))
        story.append(Spacer(1, 10))
    
    # Crisis Resources
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e8e0d8')))
    story.append(Spacer(1, 15))
    story.append(Paragraph("🆘 Crisis Resources", styles['SectionTitle']))
    story.append(Paragraph("• National Suicide Prevention Lifeline: 988 (call or text)", styles['BodyText']))
    story.append(Paragraph("• Crisis Text Line: Text HOME to 741741", styles['BodyText']))
    story.append(Paragraph("• International Association for Suicide Prevention: https://www.iasp.info/resources/Crisis_Centres/", styles['BodyText']))
    
    # Footer
    story.append(Spacer(1, 30))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e8e0d8')))
    story.append(Spacer(1, 10))
    story.append(Paragraph("This report was generated by HealthSphere - Your Mental Wellness Companion", styles['Footer']))
    story.append(Paragraph("This is not a clinical diagnosis. Please consult a healthcare professional for medical advice.", styles['Footer']))
    
    # Build PDF
    doc.build(story)
    buffer.seek(0)
    return buffer

