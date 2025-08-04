import React, { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  CircularProgress,
  Alert
} from '@mui/material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [forecastsRes] = await Promise.all([
        axios.get('/api/forecasts')
      ]);

      const forecasts = forecastsRes.data;
      
      // Calculate statistics
      const totalForecasts = forecasts.length;
      const submittedForecasts = forecasts.filter(f => f.status === 'submitted').length;
      const approvedForecasts = forecasts.filter(f => f.status === 'approved').length;
      const totalBudget = forecasts.reduce((sum, f) => sum + (f.totalBudget || 0), 0);

      // Prepare chart data
      const statusData = [
        { name: 'Draft', value: forecasts.filter(f => f.status === 'draft').length },
        { name: 'Submitted', value: submittedForecasts },
        { name: 'Reviewed', value: forecasts.filter(f => f.status === 'reviewed').length },
        { name: 'Approved', value: approvedForecasts }
      ];

      const departmentData = forecasts.reduce((acc, forecast) => {
        const deptName = forecast.department?.name || 'Unknown Department';
        const existing = acc.find(item => item.name === deptName);
        if (existing) {
          existing.budget += (forecast.totalBudget || 0);
        } else {
          acc.push({ name: deptName, budget: forecast.totalBudget || 0 });
        }
        return acc;
      }, []);

      setStats({
        totalForecasts,
        submittedForecasts,
        approvedForecasts,
        totalBudget,
        statusData: statusData.filter(item => item.value > 0), // Only show non-zero values
        departmentData
      });
      setError('');
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      setError('Failed to load dashboard data. Please check if the backend server is running.');
      // Set empty stats to prevent null errors
      setStats({
        totalForecasts: 0,
        submittedForecasts: 0,
        approvedForecasts: 0,
        totalBudget: 0,
        statusData: [],
        departmentData: []
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="50vh">
        <CircularProgress />
        <Typography variant="h6" sx={{ ml: 2 }}>Loading dashboard...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box>
        <Typography variant="h4" gutterBottom>Dashboard</Typography>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Card>
          <CardContent>
            <Typography variant="h6" align="center" color="text.secondary">
              No data available. Please ensure:
            </Typography>
            <Box component="ul" sx={{ mt: 2 }}>
              <li>Backend server is running on port 5000</li>
              <li>MongoDB is connected</li>
              <li>You have created some forecast data</li>
            </Box>
          </CardContent>
        </Card>
      </Box>
    );
  }

  // Additional safety check
  if (!stats) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="50vh">
        <Typography variant="h6">No data available</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>
      
      <Grid container spacing={3}>
        {/* Stats Cards */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Forecasts
              </Typography>
              <Typography variant="h5" component="h2">
                {stats.totalForecasts || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Submitted
              </Typography>
              <Typography variant="h5" component="h2">
                {stats.submittedForecasts || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Approved
              </Typography>
              <Typography variant="h5" component="h2">
                {stats.approvedForecasts || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Budget
              </Typography>
              <Typography variant="h5" component="h2">
                ${(stats.totalBudget || 0).toLocaleString()}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Charts */}
        {stats.statusData && stats.statusData.length > 0 ? (
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Forecast Status Distribution
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={stats.statusData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {stats.statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>
        ) : (
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Forecast Status Distribution
                </Typography>
                <Box display="flex" justifyContent="center" alignItems="center" height={300}>
                  <Typography color="text.secondary">
                    No forecast data available
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        )}

        {stats.departmentData && stats.departmentData.length > 0 ? (
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Budget by Department
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={stats.departmentData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip formatter={(value) => [`$${value.toLocaleString()}`, 'Budget']} />
                    <Legend />
                    <Bar dataKey="budget" fill="#8884d8" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>
        ) : (
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Budget by Department
                </Typography>
                <Box display="flex" justifyContent="center" alignItems="center" height={300}>
                  <Typography color="text.secondary">
                    No department budget data available
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        )}
      </Grid>
    </Box>
  );
};

export default Dashboard;
