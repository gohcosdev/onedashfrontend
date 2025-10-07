import { ref, computed, reactive } from 'vue'
import type { Article, ArticleFilters } from '@/types'

// Mock data - Web Hosting related articles
const mockArticles: Article[] = [
  {
    id: '1',
    title: 'How to Fix SSL Certificate Errors',
    content: `SSL certificate errors can be frustrating for website owners and visitors alike. Here's a comprehensive guide to diagnose and fix common SSL issues.

## Common SSL Certificate Errors

1. **Certificate Not Trusted**: This occurs when the SSL certificate is issued by an untrusted Certificate Authority.
2. **Certificate Expired**: SSL certificates have expiration dates and need to be renewed regularly.
3. **Hostname Mismatch**: The certificate doesn't match the domain name in the browser's address bar.

## Troubleshooting Steps

### Step 1: Check Certificate Validity
Use online SSL checkers to verify your certificate's status and expiration date.

### Step 2: Verify Installation
Ensure the certificate is properly installed on your web server.

### Step 3: Check Certificate Chain
Make sure all intermediate certificates are installed correctly.

## Prevention Tips

- Set up automatic renewal for your SSL certificates
- Monitor certificate expiration dates
- Use reputable Certificate Authorities
- Test your SSL configuration regularly`,
    excerpt: 'Learn how to diagnose and fix common SSL certificate errors that affect website security and user trust.',
    category: 'Security',
    tags: ['ssl', 'certificates', 'https', 'security'],
    author: 'Tech Support Team',
    publishedAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-20'),
    status: 'published',
    views: 1250
  },
  {
    id: '2',
    title: 'Website Loading Slowly? Here\'s How to Fix It',
    content: `Website speed is crucial for user experience and SEO rankings. Here are proven strategies to optimize your website's loading time.

## Common Causes of Slow Loading

1. **Large Images**: Unoptimized images are often the biggest culprit
2. **Too Many HTTP Requests**: Multiple scripts and stylesheets slow down loading
3. **Poor Hosting Performance**: Inadequate server resources
4. **Lack of Caching**: Not utilizing browser or server-side caching

## Optimization Techniques

### Image Optimization
- Compress images using tools like TinyPNG or ImageOptim
- Use modern formats like WebP when possible
- Implement responsive images with srcset

### Minimize HTTP Requests
- Combine CSS and JavaScript files
- Use CSS sprites for icons
- Remove unnecessary plugins and scripts

### Enable Caching
- Configure browser caching with proper headers
- Use CDN services like Cloudflare
- Implement server-side caching

### Database Optimization
- Clean up unnecessary data
- Optimize database queries
- Use database caching solutions

## Performance Testing Tools

- Google PageSpeed Insights
- GTmetrix
- Pingdom Website Speed Test
- WebPageTest.org`,
    excerpt: 'Comprehensive guide to diagnosing and fixing slow website loading times with proven optimization techniques.',
    category: 'Performance',
    tags: ['speed', 'optimization', 'performance', 'seo'],
    author: 'Performance Team',
    publishedAt: new Date('2024-01-10'),
    updatedAt: new Date('2024-01-18'),
    status: 'published',
    views: 890
  },
  {
    id: '3',
    title: 'Understanding DNS Propagation Issues',
    content: `DNS propagation can be confusing for website owners. This guide explains what DNS propagation is and how to troubleshoot related issues.

## What is DNS Propagation?

DNS propagation is the process by which changes to DNS records are distributed across the internet. When you update DNS settings, it takes time for these changes to reach all DNS servers worldwide.

## Typical Propagation Times

- **A Records**: 1-24 hours
- **MX Records**: 1-4 hours  
- **CNAME Records**: 1-24 hours
- **NS Records**: 24-48 hours

## Common DNS Issues

### Website Not Loading After Changes
This is the most common issue during DNS updates. Users might see:
- "This site can't be reached" errors
- Old website content
- Email delivery problems

### Mixed Results
Some users can access the new site while others cannot, depending on which DNS servers they're using.

## Troubleshooting Steps

### 1. Check DNS Records
Use tools like dig or nslookup to verify your DNS records:
\`\`\`
dig yourdomain.com A
nslookup yourdomain.com
\`\`\`

### 2. Use DNS Checker Tools
Online tools can show propagation status globally:
- whatsmydns.net
- dnschecker.org
- dns-lookup.com

### 3. Clear DNS Cache
- Flush local DNS cache on your computer
- Clear browser DNS cache
- Contact ISP if issues persist

## Best Practices

- Plan DNS changes during low-traffic periods
- Lower TTL values before making changes
- Keep old servers running during transition
- Monitor propagation with online tools`,
    excerpt: 'Learn about DNS propagation, common issues, and how to troubleshoot DNS-related problems effectively.',
    category: 'DNS',
    tags: ['dns', 'propagation', 'domain', 'troubleshooting'],
    author: 'Network Team',
    publishedAt: new Date('2024-01-08'),
    updatedAt: new Date('2024-01-16'),
    status: 'published',
    views: 675
  },
  {
    id: '4',
    title: 'Email Setup and Troubleshooting Guide',
    content: `Setting up email for your domain can be complex. This guide covers common email hosting issues and their solutions.

## Email Setup Basics

### MX Records Configuration
MX (Mail Exchange) records tell other mail servers where to deliver emails for your domain.

Priority values determine the order of mail server attempts:
- Lower numbers = higher priority
- Multiple MX records provide redundancy

### Common MX Record Settings
For popular email providers:

**Google Workspace:**
- 1 ASPMX.L.GOOGLE.COM
- 5 ALT1.ASPMX.L.GOOGLE.COM
- 5 ALT2.ASPMX.L.GOOGLE.COM

**Microsoft 365:**
- 0 yourdomain-com.mail.protection.outlook.com

## Email Client Configuration

### IMAP Settings
- **Incoming Server**: mail.yourdomain.com
- **Port**: 993 (SSL) or 143 (non-SSL)
- **Security**: SSL/TLS recommended

### SMTP Settings  
- **Outgoing Server**: mail.yourdomain.com
- **Port**: 587 (TLS) or 465 (SSL)
- **Authentication**: Required

## Common Email Issues

### 1. Emails Not Being Received
- Check MX records are correctly configured
- Verify DNS propagation is complete
- Check spam folders
- Confirm email quotas aren't full

### 2. Cannot Send Emails
- Verify SMTP settings
- Check authentication credentials
- Confirm outgoing ports aren't blocked
- Review server logs for errors

### 3. Email Marked as Spam
- Set up SPF records
- Configure DKIM signing
- Implement DMARC policy
- Maintain good sender reputation

## Security Best Practices

- Use strong passwords
- Enable two-factor authentication
- Keep email clients updated
- Be cautious with email attachments
- Use encrypted connections (SSL/TLS)`,
    excerpt: 'Complete guide to setting up and troubleshooting email hosting, including common configuration issues.',
    category: 'Email',
    tags: ['email', 'mx-records', 'smtp', 'imap', 'troubleshooting'],
    author: 'Email Team',
    publishedAt: new Date('2024-01-05'),
    updatedAt: new Date('2024-01-14'),
    status: 'published',
    views: 1150
  },
  {
    id: '5',
    title: 'Backup and Recovery Best Practices',
    content: `Regular backups are essential for website security. Learn how to implement a comprehensive backup strategy for your web hosting.

## Why Backups Matter

Website disasters can happen anytime:
- Server hardware failures
- Cyberattacks and malware
- Human errors during updates
- Natural disasters affecting data centers

## Types of Backups

### Full Backups
Complete copy of all website files and databases. Takes longer but provides complete restore capability.

### Incremental Backups
Only backs up changes since the last backup. Faster and uses less storage space.

### Database Backups
Separate backups of your website's database, crucial for dynamic websites.

## Backup Strategies

### The 3-2-1 Rule
- **3** copies of important data
- **2** different storage media
- **1** off-site backup

### Automated vs Manual Backups
**Automated Backups:**
- Consistent and reliable
- No human error
- Can run during off-peak hours

**Manual Backups:**
- More control over timing
- Can include specific files
- Good for major changes

## Backup Locations

### Local Server Storage
- Fast restore times
- Full control over data
- Risk: Same location as original

### Cloud Storage
- Off-site protection
- Scalable storage
- Accessible from anywhere

### Physical Media
- Complete offline protection
- One-time cost
- Requires manual handling

## Testing Your Backups

Regular testing ensures backups work when needed:
- Schedule monthly restore tests
- Verify file integrity
- Test on staging environment
- Document restore procedures

## Backup Tools and Services

### cPanel Backup Features
- File Manager backups
- Database backups via phpMyAdmin
- Full account backups

### Third-Party Solutions
- UpdraftPlus (WordPress)
- Acronis Cyber Backup
- Carbonite Safe

### Command Line Tools
\`\`\`bash
# Database backup
mysqldump -u username -p database_name > backup.sql

# File system backup
tar -czf backup.tar.gz /path/to/website
\`\`\`

## Recovery Planning

### Recovery Time Objective (RTO)
How quickly you need to restore service after an incident.

### Recovery Point Objective (RPO)  
How much data you can afford to lose (time between backups).

### Documentation
- Maintain updated restore procedures
- Keep emergency contact information
- Document backup locations and credentials`,
    excerpt: 'Essential guide to implementing robust backup strategies and recovery procedures for web hosting.',
    category: 'Backup',
    tags: ['backup', 'recovery', 'disaster-recovery', 'data-protection'],
    author: 'Infrastructure Team',
    publishedAt: new Date('2024-01-03'),
    updatedAt: new Date('2024-01-12'),
    status: 'published',
    views: 825
  }
]

const articles = ref<Article[]>([...mockArticles])
const filters = reactive<ArticleFilters>({
  search: '',
  category: '',
  status: ''
})

export function useArticles() {
  const filteredArticles = computed(() => {
    return articles.value.filter(article => {
      const matchesSearch = !filters.search || 
        article.title.toLowerCase().includes(filters.search.toLowerCase()) ||
        article.content.toLowerCase().includes(filters.search.toLowerCase()) ||
        article.tags.some(tag => tag.toLowerCase().includes(filters.search.toLowerCase()))
      
      const matchesCategory = !filters.category || article.category === filters.category
      const matchesStatus = !filters.status || article.status === filters.status
      
      return matchesSearch && matchesCategory && matchesStatus
    })
  })

  const categories = computed(() => {
    const cats = articles.value.map(article => article.category)
    return [...new Set(cats)].sort()
  })

  const addArticle = (article: Omit<Article, 'id' | 'publishedAt' | 'updatedAt' | 'views'>) => {
    const newArticle: Article = {
      ...article,
      id: Date.now().toString(),
      publishedAt: new Date(),
      updatedAt: new Date(),
      views: 0
    }
    articles.value.unshift(newArticle)
  }

  const updateArticle = (id: string, updates: Partial<Article>) => {
    const index = articles.value.findIndex(article => article.id === id)
    if (index !== -1) {
      articles.value[index] = {
        ...articles.value[index],
        ...updates,
        updatedAt: new Date()
      }
    }
  }

  const deleteArticle = (id: string) => {
    const index = articles.value.findIndex(article => article.id === id)
    if (index !== -1) {
      articles.value.splice(index, 1)
    }
  }

  const getArticleById = (id: string) => {
    return articles.value.find(article => article.id === id)
  }

  const incrementViews = (id: string) => {
    const article = articles.value.find(a => a.id === id)
    if (article) {
      article.views++
    }
  }

  return {
    articles: filteredArticles,
    allArticles: articles,
    filters,
    categories,
    addArticle,
    updateArticle,
    deleteArticle,
    getArticleById,
    incrementViews
  }
}