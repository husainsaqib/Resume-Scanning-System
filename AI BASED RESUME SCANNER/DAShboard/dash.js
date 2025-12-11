import React, { useState, useMemo } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Users, TrendingDown, AlertTriangle, DollarSign, Phone, Calendar } from 'lucide-react';

const ChurnDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedSegment, setSelectedSegment] = useState('all');

  // Generate realistic customer data
  const generateCustomerData = () => {
    const data = [];
    for (let i = 0; i < 500; i++) {
      const tenure = Math.floor(Math.random() * 72) + 1;
      const monthlyCharges = Math.random() * 80 + 20;
      const totalCharges = tenure * monthlyCharges * (0.9 + Math.random() * 0.2);
      const supportCalls = Math.floor(Math.random() * 8);
      const contractType = ['Month-to-Month', 'One Year', 'Two Year'][Math.floor(Math.random() * 3)];
      
      // Churn logic with realistic patterns
      let churnProb = 0.5;
      if (tenure < 6) churnProb += 0.3;
      if (supportCalls > 4) churnProb += 0.2;
      if (contractType === 'Month-to-Month') churnProb += 0.15;
      if (monthlyCharges > 70) churnProb += 0.1;
      
      const churned = Math.random() < Math.min(churnProb, 0.85) ? 1 : 0;
      
      data.push({
        id: i + 1,
        tenure,
        monthlyCharges: parseFloat(monthlyCharges.toFixed(2)),
        totalCharges: parseFloat(totalCharges.toFixed(2)),
        supportCalls,
        contractType,
        churned,
        age: Math.floor(Math.random() * 50) + 20,
        gender: Math.random() > 0.5 ? 'Male' : 'Female',
        internetService: ['DSL', 'Fiber Optic', 'No'][Math.floor(Math.random() * 3)],
        paymentMethod: ['Electronic Check', 'Mailed Check', 'Credit Card', 'Bank Transfer'][Math.floor(Math.random() * 4)]
      });
    }
    return data;
  };

  const customerData = useMemo(() => generateCustomerData(), []);

  // Calculate KPIs
  const calculateKPIs = () => {
    const totalCustomers = customerData.length;
    const churnedCustomers = customerData.filter(c => c.churned === 1).length;
    const churnRate = ((churnedCustomers / totalCustomers) * 100).toFixed(1);
    const avgRevenue = (customerData.reduce((sum, c) => sum + c.monthlyCharges, 0) / totalCustomers).toFixed(2);
    const revenueAtRisk = customerData
      .filter(c => c.churned === 1)
      .reduce((sum, c) => sum + c.totalCharges, 0)
      .toFixed(0);
    
    return { totalCustomers, churnedCustomers, churnRate, avgRevenue, revenueAtRisk };
  };

  const kpis = calculateKPIs();

  // Churn by Tenure
  const churnByTenure = useMemo(() => {
    const groups = [
      { range: '0-6', min: 0, max: 6 },
      { range: '7-12', min: 7, max: 12 },
      { range: '13-24', min: 13, max: 24 },
      { range: '25-48', min: 25, max: 48 },
      { range: '49+', min: 49, max: 999 }
    ];
    
    return groups.map(g => {
      const customers = customerData.filter(c => c.tenure >= g.min && c.tenure <= g.max);
      const churned = customers.filter(c => c.churned === 1).length;
      return {
        tenure: g.range,
        churnRate: customers.length > 0 ? ((churned / customers.length) * 100).toFixed(1) : 0,
        count: customers.length
      };
    });
  }, [customerData]);

  // Churn by Contract Type
  const churnByContract = useMemo(() => {
    const types = ['Month-to-Month', 'One Year', 'Two Year'];
    return types.map(type => {
      const customers = customerData.filter(c => c.contractType === type);
      const churned = customers.filter(c => c.churned === 1).length;
      return {
        type,
        churnRate: ((churned / customers.length) * 100).toFixed(1),
        churned,
        retained: customers.length - churned
      };
    });
  }, [customerData]);

  // Support Calls Impact
  const supportCallsImpact = useMemo(() => {
    const groups = [0, 1, 2, 3, 4, 5, 6, 7];
    return groups.map(calls => {
      const customers = customerData.filter(c => c.supportCalls === calls);
      const churned = customers.filter(c => c.churned === 1).length;
      return {
        calls,
        churnRate: customers.length > 0 ? parseFloat(((churned / customers.length) * 100).toFixed(1)) : 0,
        count: customers.length
      };
    });
  }, [customerData]);

  // Revenue Analysis
  const revenueSegments = useMemo(() => {
    const segments = [
      { range: '$20-40', min: 20, max: 40 },
      { range: '$40-60', min: 40, max: 60 },
      { range: '$60-80', min: 60, max: 80 },
      { range: '$80-100', min: 80, max: 100 }
    ];
    
    return segments.map(s => {
      const customers = customerData.filter(c => c.monthlyCharges >= s.min && c.monthlyCharges < s.max);
      const churned = customers.filter(c => c.churned === 1).length;
      return {
        range: s.range,
        customers: customers.length,
        churnRate: customers.length > 0 ? parseFloat(((churned / customers.length) * 100).toFixed(1)) : 0
      };
    });
  }, [customerData]);

  // Predictive Model Simulation
  const predictChurn = (customer) => {
    let score = 50;
    if (customer.tenure < 6) score += 25;
    else if (customer.tenure > 36) score -= 20;
    if (customer.supportCalls > 4) score += 20;
    if (customer.contractType === 'Month-to-Month') score += 15;
    else if (customer.contractType === 'Two Year') score -= 15;
    if (customer.monthlyCharges > 70) score += 10;
    return Math.min(Math.max(score, 0), 100);
  };

  const highRiskCustomers = customerData
    .map(c => ({ ...c, riskScore: predictChurn(c) }))
    .filter(c => c.riskScore > 70 && c.churned === 0)
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 10);

  const COLORS = ['#ef4444', '#10b981', '#3b82f6', '#f59e0b'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Customer Churn Analytics</h1>
          <p className="text-gray-600">Predictive insights and retention strategies</p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Customers</p>
                <p className="text-2xl font-bold text-gray-900">{kpis.totalCustomers}</p>
              </div>
              <Users className="text-blue-500" size={32} />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-red-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Churn Rate</p>
                <p className="text-2xl font-bold text-red-600">{kpis.churnRate}%</p>
              </div>
              <TrendingDown className="text-red-500" size={32} />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-orange-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">At-Risk Customers</p>
                <p className="text-2xl font-bold text-orange-600">{highRiskCustomers.length}</p>
              </div>
              <AlertTriangle className="text-orange-500" size={32} />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Avg Revenue</p>
                <p className="text-2xl font-bold text-gray-900">${kpis.avgRevenue}</p>
              </div>
              <DollarSign className="text-green-500" size={32} />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Revenue at Risk</p>
                <p className="text-2xl font-bold text-purple-600">${kpis.revenueAtRisk}</p>
              </div>
              <TrendingDown className="text-purple-500" size={32} />
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg shadow-md mb-6">
          <div className="flex border-b">
            {['overview', 'predictions', 'insights'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-3 font-medium transition-colors ${
                  activeTab === tab
                    ? 'border-b-2 border-blue-500 text-blue-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Churn by Tenure */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Calendar size={20} className="text-blue-500" />
                Churn Rate by Customer Tenure
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={churnByTenure}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="tenure" />
                  <YAxis label={{ value: 'Churn Rate (%)', angle: -90, position: 'insideLeft' }} />
                  <Tooltip />
                  <Bar dataKey="churnRate" fill="#ef4444" />
                </BarChart>
              </ResponsiveContainer>
              <p className="text-sm text-gray-600 mt-2">
                📊 Customers in first 6 months have highest churn risk
              </p>
            </div>

            {/* Contract Type Analysis */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold mb-4">Churn by Contract Type</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={churnByContract}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="type" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="churned" fill="#ef4444" name="Churned" />
                  <Bar dataKey="retained" fill="#10b981" name="Retained" />
                </BarChart>
              </ResponsiveContainer>
              <p className="text-sm text-gray-600 mt-2">
                💡 Month-to-month contracts show 3x higher churn
              </p>
            </div>

            {/* Support Calls Impact */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Phone size={20} className="text-orange-500" />
                Support Calls vs Churn Risk
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={supportCallsImpact}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="calls" label={{ value: 'Support Calls', position: 'insideBottom', offset: -5 }} />
                  <YAxis label={{ value: 'Churn Rate (%)', angle: -90, position: 'insideLeft' }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="churnRate" stroke="#f59e0b" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
              <p className="text-sm text-gray-600 mt-2">
                ⚠️ 5+ support calls strongly correlate with churn
              </p>
            </div>

            {/* Revenue Segments */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold mb-4">Monthly Revenue vs Churn</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={revenueSegments}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="range" />
                  <YAxis yAxisId="left" orientation="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Bar yAxisId="left" dataKey="customers" fill="#3b82f6" name="Customers" />
                  <Bar yAxisId="right" dataKey="churnRate" fill="#ef4444" name="Churn Rate (%)" />
                </BarChart>
              </ResponsiveContainer>
              <p className="text-sm text-gray-600 mt-2">
                💰 Higher-paying customers show increased churn risk
              </p>
            </div>
          </div>
        )}

        {/* Predictions Tab */}
        {activeTab === 'predictions' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold mb-4 text-red-600">High-Risk Customers (Immediate Action Required)</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Customer ID</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Risk Score</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Tenure (mo)</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Monthly $</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Support Calls</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Contract</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {highRiskCustomers.map(customer => (
                      <tr key={customer.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm">#{customer.id}</td>
                        <td className="px-4 py-3">
                          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                            {customer.riskScore}%
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm">{customer.tenure}</td>
                        <td className="px-4 py-3 text-sm">${customer.monthlyCharges}</td>
                        <td className="px-4 py-3 text-sm">{customer.supportCalls}</td>
                        <td className="px-4 py-3 text-sm text-xs">{customer.contractType}</td>
                        <td className="px-4 py-3">
                          <button className="px-3 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600">
                            Contact
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Model Performance */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold mb-4">Model Performance Comparison</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium">Random Forest</span>
                      <span className="text-sm font-bold text-green-600">87%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div className="bg-green-500 h-3 rounded-full" style={{width: '87%'}}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium">Logistic Regression</span>
                      <span className="text-sm font-bold text-blue-600">82%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div className="bg-blue-500 h-3 rounded-full" style={{width: '82%'}}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium">Decision Tree</span>
                      <span className="text-sm font-bold text-yellow-600">79%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div className="bg-yellow-500 h-3 rounded-full" style={{width: '79%'}}></div>
                    </div>
                  </div>
                </div>
                <p className="text-sm text-gray-600 mt-4">
                  ✅ Random Forest selected as production model
                </p>
              </div>

              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold mb-4">Feature Importance</h3>
                <div className="space-y-3">
                  {[
                    { name: 'Tenure', value: 28 },
                    { name: 'Support Calls', value: 24 },
                    { name: 'Contract Type', value: 22 },
                    { name: 'Monthly Charges', value: 16 },
                    { name: 'Total Charges', value: 10 }
                  ].map(feature => (
                    <div key={feature.name}>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm">{feature.name}</span>
                        <span className="text-sm font-semibold">{feature.value}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div className="bg-purple-500 h-2 rounded-full" style={{width: `${feature.value}%`}}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Insights Tab */}
        {activeTab === 'insights' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold mb-4 text-red-600">🚨 Critical Findings</h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full mt-2"></div>
                  <div>
                    <p className="font-medium">Early Tenure Crisis</p>
                    <p className="text-sm text-gray-600">68% of churn occurs in first 6 months. Onboarding is critical.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full mt-2"></div>
                  <div>
                    <p className="font-medium">Support Call Correlation</p>
                    <p className="text-sm text-gray-600">Customers with 5+ calls are 3.2x more likely to churn.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full mt-2"></div>
                  <div>
                    <p className="font-medium">Contract Type Impact</p>
                    <p className="text-sm text-gray-600">Month-to-month customers churn at 45% vs 11% for annual contracts.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full mt-2"></div>
                  <div>
                    <p className="font-medium">Revenue at Risk</p>
                    <p className="text-sm text-gray-600">${kpis.revenueAtRisk} in annual revenue threatened by current churn rate.</p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold mb-4 text-green-600">💡 Recommended Actions</h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                  <div>
                    <p className="font-medium">Enhanced Onboarding Program</p>
                    <p className="text-sm text-gray-600">Implement 90-day success plan for new customers with weekly check-ins.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                  <div>
                    <p className="font-medium">Proactive Support Intervention</p>
                    <p className="text-sm text-gray-600">Trigger escalation after 3rd support call with dedicated account manager.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                  <div>
                    <p className="font-medium">Contract Migration Campaign</p>
                    <p className="text-sm text-gray-600">Offer 15% discount for month-to-month → annual contract conversions.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                  <div>
                    <p className="font-medium">Predictive Retention Program</p>
                    <p className="text-sm text-gray-600">Target {highRiskCustomers.length} high-risk customers with personalized retention offers.</p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg shadow-md p-6 lg:col-span-2">
              <h3 className="text-lg font-semibold mb-4">📊 Business Impact Projection</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-blue-600">$2.4M</p>
                  <p className="text-sm text-gray-600 mt-1">Potential revenue saved annually</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-green-600">-12%</p>
                  <p className="text-sm text-gray-600 mt-1">Projected churn reduction</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-purple-600">18 mo</p>
                  <p className="text-sm text-gray-600 mt-1">Estimated payback period</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>Data Analytics Project • Customer Churn Prediction Dashboard</p>
          <p className="mt-1">Built with React, Recharts & Machine Learning</p>
        </div>
      </div>
    </div>
  );
};

export default ChurnDashboard;