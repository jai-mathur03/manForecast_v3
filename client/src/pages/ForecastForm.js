import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  MenuItem,
  Alert
} from '@mui/material';
import { Add, Delete, Save, Send } from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const ForecastForm = () => {
  const [forecast, setForecast] = useState({
    period: {
      year: new Date().getFullYear(),
      quarter: Math.ceil((new Date().getMonth() + 1) / 3)
    },
    items: []
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuth();
  const isEdit = Boolean(id);

  useEffect(() => {
    if (isEdit) {
      fetchForecast();
    } else {
      addNewItem();
    }
  }, [id]);

  const fetchForecast = async () => {
    try {
      const response = await axios.get(`/api/forecasts/${id}`);
      setForecast(response.data);
    } catch (error) {
      setError('Failed to fetch forecast');
    }
  };

  const addNewItem = () => {
    setForecast(prev => ({
      ...prev,
      items: [...prev.items, {
        position: '',
        currentCount: 0,
        forecastCount: 0,
        salaryBudget: 0,
        justification: ''
      }]
    }));
  };

  const removeItem = (index) => {
    setForecast(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const updateItem = (index, field, value) => {
    setForecast(prev => ({
      ...prev,
      items: prev.items.map((item, i) => 
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  const handleSubmit = async (status = 'draft') => {
    if (forecast.items.length === 0) {
      setError('Please add at least one forecast item');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const payload = { ...forecast, status };
      
      if (isEdit) {
        await axios.put(`/api/forecasts/${id}`, payload);
      } else {
        await axios.post('/api/forecasts', payload);
      }
      
      navigate('/forecasts');
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to save forecast');
    } finally {
      setLoading(false);
    }
  };

  const totalBudget = forecast.items.reduce((sum, item) => sum + (item.salaryBudget || 0), 0);

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        {isEdit ? 'Edit Forecast' : 'New Forecast'}
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Paper sx={{ p: 3 }}>
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Year"
              type="number"
              value={forecast.period.year}
              onChange={(e) => setForecast(prev => ({
                ...prev,
                period: { ...prev.period, year: parseInt(e.target.value) }
              }))}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              select
              label="Quarter"
              value={forecast.period.quarter}
              onChange={(e) => setForecast(prev => ({
                ...prev,
                period: { ...prev.period, quarter: parseInt(e.target.value) }
              }))}
            >
              {[1, 2, 3, 4].map(q => (
                <MenuItem key={q} value={q}>Q{q}</MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>

        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6">Forecast Items</Typography>
          <Button
            variant="outlined"
            startIcon={<Add />}
            onClick={addNewItem}
          >
            Add Position
          </Button>
        </Box>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Position</TableCell>
                <TableCell>Current Count</TableCell>
                <TableCell>Forecast Count</TableCell>
                <TableCell>Salary Budget</TableCell>
                <TableCell>Justification</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {forecast.items.map((item, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <TextField
                      fullWidth
                      placeholder="Position title"
                      value={item.position}
                      onChange={(e) => updateItem(index, 'position', e.target.value)}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      type="number"
                      value={item.currentCount}
                      onChange={(e) => updateItem(index, 'currentCount', parseInt(e.target.value) || 0)}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      type="number"
                      value={item.forecastCount}
                      onChange={(e) => updateItem(index, 'forecastCount', parseInt(e.target.value) || 0)}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      type="number"
                      value={item.salaryBudget}
                      onChange={(e) => updateItem(index, 'salaryBudget', parseFloat(e.target.value) || 0)}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      fullWidth
                      multiline
                      rows={2}
                      placeholder="Justification"
                      value={item.justification}
                      onChange={(e) => updateItem(index, 'justification', e.target.value)}
                    />
                  </TableCell>
                  <TableCell>
                    <IconButton
                      color="error"
                      onClick={() => removeItem(index)}
                    >
                      <Delete />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <Box mt={3} display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">
            Total Budget: ${totalBudget.toLocaleString()}
          </Typography>
          
          <Box>
            <Button
              variant="outlined"
              startIcon={<Save />}
              onClick={() => handleSubmit('draft')}
              disabled={loading}
              sx={{ mr: 2 }}
            >
              Save Draft
            </Button>
            <Button
              variant="contained"
              startIcon={<Send />}
              onClick={() => handleSubmit('submitted')}
              disabled={loading}
            >
              Submit
            </Button>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
};

export default ForecastForm;
