const Forecast = require('../models/Forecast');
const Department = require('../models/Department');
const User = require('../models/User');

const getConsolidatedReport = async (req, res) => {
  try {
    const { year, quarter } = req.query;
    
    console.log('Consolidated report request:', { year, quarter });
    
    let query = {};
    
    // If year and quarter specified, filter by them
    if (year && quarter) {
      query['period.year'] = parseInt(year);
      query['period.quarter'] = parseInt(quarter);
    }

    // Get all forecasts
    const forecasts = await Forecast.find(query)
      .populate('department', 'name code')
      .populate('submittedBy', 'name email')
      .populate('reviewedBy', 'name email')
      .sort({ 'period.year': -1, 'period.quarter': -1, 'department.name': 1 });

    console.log(`Found ${forecasts.length} forecasts for report`);

    // Get all departments for context
    const allDepartments = await Department.find({ isActive: true }).select('name code');

    // Calculate summary statistics
    const summary = {
      totalDepartments: allDepartments.length,
      totalForecasts: forecasts.length,
      totalBudget: forecasts.reduce((sum, f) => sum + (f.totalBudget || 0), 0),
      totalPositions: forecasts.reduce((sum, f) => 
        sum + f.items.reduce((itemSum, item) => itemSum + (item.forecastCount || 0), 0), 0
      ),
      totalCurrentPositions: forecasts.reduce((sum, f) => 
        sum + f.items.reduce((itemSum, item) => itemSum + (item.currentCount || 0), 0), 0
      ),
      statusBreakdown: {
        draft: forecasts.filter(f => f.status === 'draft').length,
        submitted: forecasts.filter(f => f.status === 'submitted').length,
        reviewed: forecasts.filter(f => f.status === 'reviewed').length,
        approved: forecasts.filter(f => f.status === 'approved').length,
        rejected: forecasts.filter(f => f.status === 'rejected').length
      }
    };

    // Group by department for detailed breakdown
    const departmentData = {};
    
    // Initialize all departments (even those without forecasts)
    allDepartments.forEach(dept => {
      departmentData[dept._id.toString()] = {
        department: dept,
        forecasts: [],
        totalBudget: 0,
        totalPositions: 0,
        totalCurrentPositions: 0,
        statusCounts: {
          draft: 0,
          submitted: 0,
          reviewed: 0,
          approved: 0,
          rejected: 0
        }
      };
    });

    // Add forecast data to departments
    forecasts.forEach(forecast => {
      if (forecast.department) {
        const deptId = forecast.department._id.toString();
        if (departmentData[deptId]) {
          departmentData[deptId].forecasts.push(forecast);
          departmentData[deptId].totalBudget += forecast.totalBudget || 0;
          departmentData[deptId].totalPositions += forecast.items.reduce((sum, item) => sum + (item.forecastCount || 0), 0);
          departmentData[deptId].totalCurrentPositions += forecast.items.reduce((sum, item) => sum + (item.currentCount || 0), 0);
          if (forecast.status && departmentData[deptId].statusCounts[forecast.status] !== undefined) {
            departmentData[deptId].statusCounts[forecast.status]++;
          }
        }
      }
    });

    // Prepare detailed forecast items for analysis
    const detailedItems = [];
    forecasts.forEach(forecast => {
      if (forecast.department && forecast.items) {
        forecast.items.forEach(item => {
          detailedItems.push({
            department: forecast.department.name,
            departmentCode: forecast.department.code,
            period: `Q${forecast.period.quarter} ${forecast.period.year}`,
            position: item.position || 'N/A',
            currentCount: item.currentCount || 0,
            forecastCount: item.forecastCount || 0,
            salaryBudget: item.salaryBudget || 0,
            justification: item.justification || '',
            status: forecast.status,
            submittedBy: forecast.submittedBy ? forecast.submittedBy.name : 'N/A',
            submittedAt: forecast.submittedAt,
            variance: (item.forecastCount || 0) - (item.currentCount || 0)
          });
        });
      }
    });

    const responseData = {
      summary,
      departmentData: Object.values(departmentData),
      forecasts,
      detailedItems,
      filters: { year, quarter },
      generatedAt: new Date()
    };

    console.log('Report data prepared successfully');
    res.json(responseData);
  } catch (error) {
    console.error('Get consolidated report error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getDepartmentReport = async (req, res) => {
  try {
    const { year, quarter } = req.query;
    const departmentId = req.params.id;

    console.log('Department report request:', { departmentId, year, quarter });

    // Check permission - HODs can only view their own department
    if (req.user.role === 'hod' && req.user.department.toString() !== departmentId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    let query = { department: departmentId };
    
    if (year && quarter) {
      query['period.year'] = parseInt(year);
      query['period.quarter'] = parseInt(quarter);
    }

    const forecasts = await Forecast.find(query)
      .populate('department', 'name code description')
      .populate('submittedBy', 'name email')
      .populate('reviewedBy', 'name email')
      .populate('comments.author', 'name email')
      .sort({ 'period.year': -1, 'period.quarter': -1 });

    const department = await Department.findById(departmentId);
    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    // Calculate department statistics
    const stats = {
      totalForecasts: forecasts.length,
      totalBudget: forecasts.reduce((sum, f) => sum + (f.totalBudget || 0), 0),
      totalPositions: forecasts.reduce((sum, f) => 
        sum + f.items.reduce((itemSum, item) => itemSum + (item.forecastCount || 0), 0), 0
      ),
      totalCurrentPositions: forecasts.reduce((sum, f) => 
        sum + f.items.reduce((itemSum, item) => itemSum + (item.currentCount || 0), 0), 0
      ),
      averageBudgetPerForecast: forecasts.length > 0 ? 
        forecasts.reduce((sum, f) => sum + (f.totalBudget || 0), 0) / forecasts.length : 0,
      statusBreakdown: {
        draft: forecasts.filter(f => f.status === 'draft').length,
        submitted: forecasts.filter(f => f.status === 'submitted').length,
        reviewed: forecasts.filter(f => f.status === 'reviewed').length,
        approved: forecasts.filter(f => f.status === 'approved').length,
        rejected: forecasts.filter(f => f.status === 'rejected').length
      }
    };

    // Get detailed items
    const detailedItems = [];
    forecasts.forEach(forecast => {
      forecast.items.forEach(item => {
        detailedItems.push({
          period: `Q${forecast.period.quarter} ${forecast.period.year}`,
          position: item.position || 'N/A',
          currentCount: item.currentCount || 0,
          forecastCount: item.forecastCount || 0,
          salaryBudget: item.salaryBudget || 0,
          justification: item.justification || '',
          status: forecast.status,
          submittedAt: forecast.submittedAt,
          variance: (item.forecastCount || 0) - (item.currentCount || 0)
        });
      });
    });

    res.json({
      department,
      stats,
      forecasts,
      detailedItems,
      generatedAt: new Date()
    });
  } catch (error) {
    console.error('Get department report error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const exportReport = async (req, res) => {
  try {
    const { year, quarter, format = 'csv', department } = req.query;
    
    console.log('Export report request:', { year, quarter, format, department });
    
    let query = {};
    
    if (year && quarter) {
      query['period.year'] = parseInt(year);
      query['period.quarter'] = parseInt(quarter);
    }
    
    if (department) {
      query.department = department;
    }

    const forecasts = await Forecast.find(query)
      .populate('department', 'name code')
      .populate('submittedBy', 'name email')
      .sort({ 'department.name': 1, 'period.year': -1, 'period.quarter': -1 });

    if (format === 'csv') {
      // Generate CSV
      let csv = 'Department,Department Code,Period,Position,Current Count,Forecast Count,Variance,Salary Budget,Status,Submitted By,Submitted Date,Justification\n';
      
      forecasts.forEach(forecast => {
        if (forecast.items && forecast.items.length > 0) {
          forecast.items.forEach(item => {
            const variance = (item.forecastCount || 0) - (item.currentCount || 0);
            const submittedDate = forecast.submittedAt ? new Date(forecast.submittedAt).toLocaleDateString() : 'Not submitted';
            const departmentName = forecast.department ? forecast.department.name : 'N/A';
            const departmentCode = forecast.department ? forecast.department.code : 'N/A';
            const submittedBy = forecast.submittedBy ? forecast.submittedBy.name : 'N/A';
            
            csv += `"${departmentName}","${departmentCode}","Q${forecast.period.quarter} ${forecast.period.year}","${item.position || 'N/A'}",${item.currentCount || 0},${item.forecastCount || 0},${variance},${item.salaryBudget || 0},"${forecast.status}","${submittedBy}","${submittedDate}","${(item.justification || '').replace(/"/g, '""')}"\n`;
          });
        }
      });

      const filename = `forecast-report-${year || 'all'}-Q${quarter || 'all'}-${Date.now()}.csv`;
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(csv);
    } else {
      // Return JSON format
      const detailedItems = [];
      forecasts.forEach(forecast => {
        if (forecast.items && forecast.items.length > 0) {
          forecast.items.forEach(item => {
            detailedItems.push({
              department: forecast.department ? forecast.department.name : 'N/A',
              departmentCode: forecast.department ? forecast.department.code : 'N/A',
              period: `Q${forecast.period.quarter} ${forecast.period.year}`,
              position: item.position || 'N/A',
              currentCount: item.currentCount || 0,
              forecastCount: item.forecastCount || 0,
              variance: (item.forecastCount || 0) - (item.currentCount || 0),
              salaryBudget: item.salaryBudget || 0,
              status: forecast.status,
              submittedBy: forecast.submittedBy ? forecast.submittedBy.name : 'N/A',
              submittedAt: forecast.submittedAt,
              justification: item.justification || ''
            });
          });
        }
      });

      res.json({
        forecasts,
        detailedItems,
        summary: {
          totalForecasts: forecasts.length,
          totalBudget: forecasts.reduce((sum, f) => sum + (f.totalBudget || 0), 0),
          totalPositions: forecasts.reduce((sum, f) => 
            sum + f.items.reduce((itemSum, item) => itemSum + (item.forecastCount || 0), 0), 0
          )
        },
        generatedAt: new Date()
      });
    }
  } catch (error) {
    console.error('Export report error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getConsolidatedReport,
  getDepartmentReport,
  exportReport
};
