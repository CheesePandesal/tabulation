-- DRAG Competition Scoring Tables
-- This file contains the SQL commands to create the drag_scores table

-- Create the drag_scores table
CREATE TABLE IF NOT EXISTS drag_scores (
    id SERIAL PRIMARY KEY,
    judge_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    entry_number INTEGER NOT NULL,
    mastery_score DECIMAL(5,2) DEFAULT 0.00,
    expression_emotion_score DECIMAL(5,2) DEFAULT 0.00,
    creativity_score DECIMAL(5,2) DEFAULT 0.00,
    stage_presence_score DECIMAL(5,2) DEFAULT 0.00,
    overall_impact_score DECIMAL(5,2) DEFAULT 0.00,
    is_locked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(judge_id, entry_number)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_drag_scores_judge_id ON drag_scores(judge_id);
CREATE INDEX IF NOT EXISTS idx_drag_scores_entry_number ON drag_scores(entry_number);
CREATE INDEX IF NOT EXISTS idx_drag_scores_is_locked ON drag_scores(is_locked);

-- Create a function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_drag_scores_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
CREATE TRIGGER trigger_update_drag_scores_updated_at
    BEFORE UPDATE ON drag_scores
    FOR EACH ROW
    EXECUTE FUNCTION update_drag_scores_updated_at();

-- Insert sample data (optional - for testing)
-- INSERT INTO drag_scores (judge_id, entry_number, mastery_score, expression_emotion_score, creativity_score, stage_presence_score, overall_impact_score, is_locked)
-- VALUES 
--     ('your-judge-id-here', 1, 25.5, 28.0, 18.5, 9.0, 9.0, false),
--     ('your-judge-id-here', 2, 23.0, 26.5, 17.0, 8.5, 8.0, false);

-- Comments for documentation
COMMENT ON TABLE drag_scores IS 'Stores scoring data for DRAG competition entries';
COMMENT ON COLUMN drag_scores.judge_id IS 'Reference to the judge who submitted the scores';
COMMENT ON COLUMN drag_scores.entry_number IS 'The entry number being scored (1-10)';
COMMENT ON COLUMN drag_scores.mastery_score IS 'Mastery score (0-30 points, 30% weight)';
COMMENT ON COLUMN drag_scores.expression_emotion_score IS 'Expression Emotion score (0-30 points, 30% weight)';
COMMENT ON COLUMN drag_scores.creativity_score IS 'Creativity score (0-20 points, 20% weight)';
COMMENT ON COLUMN drag_scores.stage_presence_score IS 'Stage Presence score (0-10 points, 10% weight)';
COMMENT ON COLUMN drag_scores.overall_impact_score IS 'Overall Impact score (0-10 points, 10% weight)';
COMMENT ON COLUMN drag_scores.is_locked IS 'Whether the scores have been finalized and locked';
